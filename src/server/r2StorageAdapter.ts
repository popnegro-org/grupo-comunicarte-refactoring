import crypto from 'crypto';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENT_UPLOAD_BYTES = 4 * 1024 * 1024;

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime',
]);

function isValidPdfPayload(body: Buffer): boolean {
  if (body.length < 512 || body.subarray(0, 5).toString('ascii') !== '%PDF-') return false;

  const source = body.toString('latin1');
  const eof = /%%EOF\s*$/.exec(source);
  if (!eof) return false;

  const beforeEof = source.slice(0, eof.index);
  const startXref = /startxref\s+(\d+)\s*$/.exec(beforeEof);
  if (!startXref) return false;

  const xrefOffset = Number(startXref[1]);
  if (!Number.isSafeInteger(xrefOffset) || xrefOffset < 0 || xrefOffset >= body.length) return false;
  if (!source.startsWith('xref', xrefOffset)) return false;

  return /\/Type\s*\/Catalog\b/.test(source)
    && /\/Type\s*\/Pages\b/.test(source)
    && /trailer\s*<</.test(beforeEof);
}

function isValidPptxPayload(body: Buffer): boolean {
  const minimumZipLength = 22;
  if (body.length < minimumZipLength || body.readUInt32LE(0) !== 0x04034b50) return false;

  // EOCD may be followed by a ZIP comment of up to 65,535 bytes.
  const searchStart = Math.max(0, body.length - minimumZipLength - 0xffff);
  let eocdOffset = -1;
  for (let offset = body.length - minimumZipLength; offset >= searchStart; offset -= 1) {
    if (body.readUInt32LE(offset) === 0x06054b50) {
      eocdOffset = offset;
      break;
    }
  }
  if (eocdOffset < 0) return false;

  const diskNumber = body.readUInt16LE(eocdOffset + 4);
  const centralDirectoryDisk = body.readUInt16LE(eocdOffset + 6);
  const entriesOnDisk = body.readUInt16LE(eocdOffset + 8);
  const totalEntries = body.readUInt16LE(eocdOffset + 10);
  const centralDirectorySize = body.readUInt32LE(eocdOffset + 12);
  const centralDirectoryOffset = body.readUInt32LE(eocdOffset + 16);
  const commentLength = body.readUInt16LE(eocdOffset + 20);

  // ZIP64 and multi-disk archives are deliberately unsupported by this upload path.
  if (
    diskNumber !== 0 ||
    centralDirectoryDisk !== 0 ||
    entriesOnDisk !== totalEntries ||
    totalEntries === 0 ||
    totalEntries === 0xffff ||
    totalEntries > 10_000 ||
    centralDirectorySize === 0xffffffff ||
    centralDirectoryOffset === 0xffffffff ||
    eocdOffset + minimumZipLength + commentLength !== body.length ||
    centralDirectoryOffset + centralDirectorySize > eocdOffset
  ) return false;

  const entries = new Set<string>();
  let cursor = centralDirectoryOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (cursor + 46 > eocdOffset || body.readUInt32LE(cursor) !== 0x02014b50) return false;

    const flags = body.readUInt16LE(cursor + 8);
    const compressionMethod = body.readUInt16LE(cursor + 10);
    const compressedSize = body.readUInt32LE(cursor + 20);
    const nameLength = body.readUInt16LE(cursor + 28);
    const extraLength = body.readUInt16LE(cursor + 30);
    const entryCommentLength = body.readUInt16LE(cursor + 32);
    const localHeaderOffset = body.readUInt32LE(cursor + 42);
    const entryEnd = cursor + 46 + nameLength + extraLength + entryCommentLength;

    if (
      (flags & 0x0001) !== 0 ||
      (compressionMethod !== 0 && compressionMethod !== 8) ||
      nameLength === 0 ||
      entryEnd > eocdOffset ||
      localHeaderOffset + 30 > centralDirectoryOffset
    ) return false;

    const name = body.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8');
    if (body.readUInt32LE(localHeaderOffset) !== 0x04034b50) return false;

    const localNameLength = body.readUInt16LE(localHeaderOffset + 26);
    const localExtraLength = body.readUInt16LE(localHeaderOffset + 28);
    const localNameStart = localHeaderOffset + 30;
    const dataOffset = localNameStart + localNameLength + localExtraLength;
    const localName = body.subarray(localNameStart, localNameStart + localNameLength).toString('utf8');

    if (
      localName !== name ||
      dataOffset + compressedSize > centralDirectoryOffset
    ) return false;

    entries.add(name);
    cursor = entryEnd;
  }

  if (cursor !== centralDirectoryOffset + centralDirectorySize) return false;

  const hasSlide = [...entries].some((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
  return entries.has('[Content_Types].xml')
    && entries.has('_rels/.rels')
    && entries.has('ppt/presentation.xml')
    && entries.has('ppt/_rels/presentation.xml.rels')
    && hasSlide;
}

export function isValidMediaKitExportPayload(format: 'pdf' | 'pptx', body: Buffer): boolean {
  if (!Buffer.isBuffer(body) || body.length === 0) return false;
  return format === 'pdf' ? isValidPdfPayload(body) : isValidPptxPayload(body);
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

export interface StorageUploadInput { key: string; body: Buffer; contentType: string; }
export interface StorageAdapter {
  upload(input: StorageUploadInput): Promise<{ key: string; url: string; bucket?: string }>;
  delete(key: string, bucketOverride?: string): Promise<void>;
  getAssetUrl(key: string, expiresInSeconds?: number, bucketOverride?: string): string;
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable de entorno ${name}.`);
  return value;
}
function sha256(value: string | Buffer): string { return crypto.createHash('sha256').update(value).digest('hex'); }
function hmac(key: Buffer | string, value: string): Buffer { return crypto.createHmac('sha256', key).update(value).digest(); }
function encodePath(key: string): string { return key.split('/').map((part) => encodeURIComponent(part)).join('/'); }
export function isSafeSupportMediaKey(canonicalId: string, key: string): boolean {
  if (!key.startsWith(`soporte/${canonicalId}/`)) return false;
  return key.split('/').every((segment) => Boolean(segment) && segment !== '.' && segment !== '..' && !segment.includes('\\') && !segment.includes('\0'));
}

export function createPresignedGetUrl(input: { endpoint: string; bucket: string; accessKey: string; secretKey: string; key: string; expiresInSeconds?: number; now?: Date }): string {
  const expiresInSeconds = input.expiresInSeconds ?? 300;
  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 1 || expiresInSeconds > 600) {
    throw new Error('La expiración de URL firmada debe estar entre 1 y 600 segundos.');
  }
  const url = new URL(`${input.endpoint.replace(/\/$/, '')}/${encodePath(input.bucket)}/${encodePath(input.key)}`);
  const amzDate = (input.now ?? new Date()).toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const query: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${input.accessKey}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresInSeconds),
    'X-Amz-SignedHeaders': 'host',
  };
  const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  const canonicalQuery = Object.keys(query).sort().map((name) => `${encode(name)}=${encode(query[name])}`).join('&');
  const canonicalRequest = ['GET', url.pathname, canonicalQuery, `host:${url.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
  const kDate = hmac(`AWS4${input.secretKey}`, dateStamp);
  const kRegion = hmac(kDate, 'auto');
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  url.search = `${canonicalQuery}&X-Amz-Signature=${signature}`;
  return url.toString();
}

class CloudflareR2StorageAdapter implements StorageAdapter {
  private readonly endpoint: string;
  private readonly bucket: string;
  private readonly uploadBucket: string;
  private readonly accessKey: string;
  private readonly secretKey: string;

  constructor(bucketEnvName = 'R2_BUCKET_NAME', uploadBucketEnvName = bucketEnvName) {
    const accountId = requiredEnv('R2_ACCOUNT_ID');
    this.endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
    this.bucket = requiredEnv(bucketEnvName);
    this.uploadBucket = process.env[uploadBucketEnvName]?.trim() || this.bucket;
    this.accessKey = requiredEnv('R2_ACCESS_KEY_ID');
    this.secretKey = requiredEnv('R2_SECRET_ACCESS_KEY');
  }

  getAssetUrl(key: string, expiresInSeconds = 300, bucketOverride = this.bucket): string {
    return createPresignedGetUrl({ endpoint: this.endpoint, bucket: bucketOverride, accessKey: this.accessKey, secretKey: this.secretKey, key, expiresInSeconds });
  }

  private async request(method: 'PUT' | 'DELETE', key: string, body?: Buffer, contentType?: string, bucket = this.uploadBucket) {
    const url = `${this.endpoint}/${encodePath(bucket)}/${encodePath(key)}`;
    const parsed = new URL(url);
    const payloadHash = body ? sha256(body) : sha256('');
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const headers: Record<string, string> = {
      host: parsed.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (contentType) headers['content-type'] = contentType;
    const signedHeaders = Object.keys(headers).sort();
    const canonicalHeaders = signedHeaders.map((name) => `${name}:${headers[name].trim()}\n`).join('');
    const canonicalRequest = [method, parsed.pathname, parsed.search.slice(1), canonicalHeaders, signedHeaders.join(';'), payloadHash].join('\n');
    const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
    const kDate = hmac(`AWS4${this.secretKey}`, dateStamp);
    const kRegion = hmac(kDate, 'auto');
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
    headers.authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders.join(';')}, Signature=${signature}`;
    const response = await fetch(url, { method, headers, body });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`R2 ${method} falló (${response.status}): ${detail.slice(0, 500)}`);
    }
  }

  async upload(input: StorageUploadInput): Promise<{ key: string; url: string; bucket: string }> {
    const contentType = input.contentType.toLowerCase();
    const isDocument = ALLOWED_DOCUMENT_MIME_TYPES.has(contentType);
    if (!ALLOWED_MEDIA_MIME_TYPES.has(contentType) && !isDocument) throw new Error(`MIME no permitido: ${contentType}.`);
    if (input.body.length === 0) throw new Error('El archivo está vacío.');
    const maxBytes = isDocument ? MAX_DOCUMENT_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
    if (input.body.length > maxBytes) throw new Error('El archivo excede el límite máximo permitido.');
    await this.request('PUT', input.key, input.body, contentType);
    return { key: input.key, url: `r2://${this.uploadBucket}/${input.key}`, bucket: this.uploadBucket };
  }

  async delete(key: string, bucketOverride = this.uploadBucket): Promise<void> { await this.request('DELETE', key, undefined, undefined, bucketOverride); }
}

let mediaAdapter: CloudflareR2StorageAdapter | null = null;
let mediaKitExportAdapter: CloudflareR2StorageAdapter | null = null;

/** Existing catalogue media remains in the shared read/source bucket. */
export function getStorageAdapter(): StorageAdapter {
  return mediaAdapter ??= new CloudflareR2StorageAdapter('R2_BUCKET_NAME', 'R2_UPLOAD_BUCKET_NAME');
}

/** Media Kit documents are written to an environment-isolated bucket. */
export function getMediaKitExportStorageAdapter(): StorageAdapter {
  // Never fall back to the shared catalogue bucket: exports require an explicit
  // environment-scoped bucket and fail closed until it is provisioned.
  return mediaKitExportAdapter ??= new CloudflareR2StorageAdapter('R2_EXPORTS_BUCKET_NAME', 'R2_EXPORTS_BUCKET_NAME');
}

export function createMediaKitAssetKey(kitId: string, format: 'pdf' | 'pptx'): string {
  const safeId = kitId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  const extension = format === 'pdf' ? 'pdf' : 'pptx';
  return `mediakit/${safeId}/exports/${format}.${extension}`;
}

/** Each upload gets an immutable object key so concurrent replacements cannot
 * overwrite bytes referenced by another transaction before its DB commit. */
export function createMediaKitExportUploadKey(kitId: string, format: 'pdf' | 'pptx'): string {
  const safeId = kitId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  const extension = format === 'pdf' ? 'pdf' : 'pptx';
  return `mediakit/${safeId}/exports/${format}-${crypto.randomBytes(16).toString('hex')}.${extension}`;
}

export function isValidMediaKitExportStorageKey(kitId: string, format: 'pdf' | 'pptx', key: string): boolean {
  const safeId = kitId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  const extension = format === 'pdf' ? 'pdf' : 'pptx';
  return new RegExp(`^mediakit/${safeId}/exports/${format}-[a-f0-9]{32}\\\\.${extension}import crypto from 'crypto';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENT_UPLOAD_BYTES = 4 * 1024 * 1024;

export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime',
]);

function isValidPdfPayload(body: Buffer): boolean {
  if (body.length < 512 || body.subarray(0, 5).toString('ascii') !== '%PDF-') return false;

  const source = body.toString('latin1');
  const eof = /%%EOF\s*$/.exec(source);
  if (!eof) return false;

  const beforeEof = source.slice(0, eof.index);
  const startXref = /startxref\s+(\d+)\s*$/.exec(beforeEof);
  if (!startXref) return false;

  const xrefOffset = Number(startXref[1]);
  if (!Number.isSafeInteger(xrefOffset) || xrefOffset < 0 || xrefOffset >= body.length) return false;
  if (!source.startsWith('xref', xrefOffset)) return false;

  return /\/Type\s*\/Catalog\b/.test(source)
    && /\/Type\s*\/Pages\b/.test(source)
    && /trailer\s*<</.test(beforeEof);
}

function isValidPptxPayload(body: Buffer): boolean {
  const minimumZipLength = 22;
  if (body.length < minimumZipLength || body.readUInt32LE(0) !== 0x04034b50) return false;

  // EOCD may be followed by a ZIP comment of up to 65,535 bytes.
  const searchStart = Math.max(0, body.length - minimumZipLength - 0xffff);
  let eocdOffset = -1;
  for (let offset = body.length - minimumZipLength; offset >= searchStart; offset -= 1) {
    if (body.readUInt32LE(offset) === 0x06054b50) {
      eocdOffset = offset;
      break;
    }
  }
  if (eocdOffset < 0) return false;

  const diskNumber = body.readUInt16LE(eocdOffset + 4);
  const centralDirectoryDisk = body.readUInt16LE(eocdOffset + 6);
  const entriesOnDisk = body.readUInt16LE(eocdOffset + 8);
  const totalEntries = body.readUInt16LE(eocdOffset + 10);
  const centralDirectorySize = body.readUInt32LE(eocdOffset + 12);
  const centralDirectoryOffset = body.readUInt32LE(eocdOffset + 16);
  const commentLength = body.readUInt16LE(eocdOffset + 20);

  // ZIP64 and multi-disk archives are deliberately unsupported by this upload path.
  if (
    diskNumber !== 0 ||
    centralDirectoryDisk !== 0 ||
    entriesOnDisk !== totalEntries ||
    totalEntries === 0 ||
    totalEntries === 0xffff ||
    totalEntries > 10_000 ||
    centralDirectorySize === 0xffffffff ||
    centralDirectoryOffset === 0xffffffff ||
    eocdOffset + minimumZipLength + commentLength !== body.length ||
    centralDirectoryOffset + centralDirectorySize > eocdOffset
  ) return false;

  const entries = new Set<string>();
  let cursor = centralDirectoryOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (cursor + 46 > eocdOffset || body.readUInt32LE(cursor) !== 0x02014b50) return false;

    const flags = body.readUInt16LE(cursor + 8);
    const compressionMethod = body.readUInt16LE(cursor + 10);
    const compressedSize = body.readUInt32LE(cursor + 20);
    const nameLength = body.readUInt16LE(cursor + 28);
    const extraLength = body.readUInt16LE(cursor + 30);
    const entryCommentLength = body.readUInt16LE(cursor + 32);
    const localHeaderOffset = body.readUInt32LE(cursor + 42);
    const entryEnd = cursor + 46 + nameLength + extraLength + entryCommentLength;

    if (
      (flags & 0x0001) !== 0 ||
      (compressionMethod !== 0 && compressionMethod !== 8) ||
      nameLength === 0 ||
      entryEnd > eocdOffset ||
      localHeaderOffset + 30 > centralDirectoryOffset
    ) return false;

    const name = body.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8');
    if (body.readUInt32LE(localHeaderOffset) !== 0x04034b50) return false;

    const localNameLength = body.readUInt16LE(localHeaderOffset + 26);
    const localExtraLength = body.readUInt16LE(localHeaderOffset + 28);
    const localNameStart = localHeaderOffset + 30;
    const dataOffset = localNameStart + localNameLength + localExtraLength;
    const localName = body.subarray(localNameStart, localNameStart + localNameLength).toString('utf8');

    if (
      localName !== name ||
      dataOffset + compressedSize > centralDirectoryOffset
    ) return false;

    entries.add(name);
    cursor = entryEnd;
  }

  if (cursor !== centralDirectoryOffset + centralDirectorySize) return false;

  const hasSlide = [...entries].some((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
  return entries.has('[Content_Types].xml')
    && entries.has('_rels/.rels')
    && entries.has('ppt/presentation.xml')
    && entries.has('ppt/_rels/presentation.xml.rels')
    && hasSlide;
}

export function isValidMediaKitExportPayload(format: 'pdf' | 'pptx', body: Buffer): boolean {
  if (!Buffer.isBuffer(body) || body.length === 0) return false;
  return format === 'pdf' ? isValidPdfPayload(body) : isValidPptxPayload(body);
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

export interface StorageUploadInput { key: string; body: Buffer; contentType: string; }
export interface StorageAdapter {
  upload(input: StorageUploadInput): Promise<{ key: string; url: string; bucket?: string }>;
  delete(key: string, bucketOverride?: string): Promise<void>;
  getAssetUrl(key: string, expiresInSeconds?: number, bucketOverride?: string): string;
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable de entorno ${name}.`);
  return value;
}
function sha256(value: string | Buffer): string { return crypto.createHash('sha256').update(value).digest('hex'); }
function hmac(key: Buffer | string, value: string): Buffer { return crypto.createHmac('sha256', key).update(value).digest(); }
function encodePath(key: string): string { return key.split('/').map((part) => encodeURIComponent(part)).join('/'); }
export function isSafeSupportMediaKey(canonicalId: string, key: string): boolean {
  if (!key.startsWith(`soporte/${canonicalId}/`)) return false;
  return key.split('/').every((segment) => Boolean(segment) && segment !== '.' && segment !== '..' && !segment.includes('\\') && !segment.includes('\0'));
}

export function createPresignedGetUrl(input: { endpoint: string; bucket: string; accessKey: string; secretKey: string; key: string; expiresInSeconds?: number; now?: Date }): string {
  const expiresInSeconds = input.expiresInSeconds ?? 300;
  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 1 || expiresInSeconds > 600) {
    throw new Error('La expiración de URL firmada debe estar entre 1 y 600 segundos.');
  }
  const url = new URL(`${input.endpoint.replace(/\/$/, '')}/${encodePath(input.bucket)}/${encodePath(input.key)}`);
  const amzDate = (input.now ?? new Date()).toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const query: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${input.accessKey}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresInSeconds),
    'X-Amz-SignedHeaders': 'host',
  };
  const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  const canonicalQuery = Object.keys(query).sort().map((name) => `${encode(name)}=${encode(query[name])}`).join('&');
  const canonicalRequest = ['GET', url.pathname, canonicalQuery, `host:${url.host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
  const kDate = hmac(`AWS4${input.secretKey}`, dateStamp);
  const kRegion = hmac(kDate, 'auto');
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  url.search = `${canonicalQuery}&X-Amz-Signature=${signature}`;
  return url.toString();
}

class CloudflareR2StorageAdapter implements StorageAdapter {
  private readonly endpoint: string;
  private readonly bucket: string;
  private readonly uploadBucket: string;
  private readonly accessKey: string;
  private readonly secretKey: string;

  constructor(bucketEnvName = 'R2_BUCKET_NAME', uploadBucketEnvName = bucketEnvName) {
    const accountId = requiredEnv('R2_ACCOUNT_ID');
    this.endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
    this.bucket = requiredEnv(bucketEnvName);
    this.uploadBucket = process.env[uploadBucketEnvName]?.trim() || this.bucket;
    this.accessKey = requiredEnv('R2_ACCESS_KEY_ID');
    this.secretKey = requiredEnv('R2_SECRET_ACCESS_KEY');
  }

  getAssetUrl(key: string, expiresInSeconds = 300, bucketOverride = this.bucket): string {
    return createPresignedGetUrl({ endpoint: this.endpoint, bucket: bucketOverride, accessKey: this.accessKey, secretKey: this.secretKey, key, expiresInSeconds });
  }

  private async request(method: 'PUT' | 'DELETE', key: string, body?: Buffer, contentType?: string, bucket = this.uploadBucket) {
    const url = `${this.endpoint}/${encodePath(bucket)}/${encodePath(key)}`;
    const parsed = new URL(url);
    const payloadHash = body ? sha256(body) : sha256('');
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const headers: Record<string, string> = {
      host: parsed.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (contentType) headers['content-type'] = contentType;
    const signedHeaders = Object.keys(headers).sort();
    const canonicalHeaders = signedHeaders.map((name) => `${name}:${headers[name].trim()}\n`).join('');
    const canonicalRequest = [method, parsed.pathname, parsed.search.slice(1), canonicalHeaders, signedHeaders.join(';'), payloadHash].join('\n');
    const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
    const kDate = hmac(`AWS4${this.secretKey}`, dateStamp);
    const kRegion = hmac(kDate, 'auto');
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
    headers.authorization = `AWS4-HMAC-SHA256 Credential=${this.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders.join(';')}, Signature=${signature}`;
    const response = await fetch(url, { method, headers, body });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`R2 ${method} falló (${response.status}): ${detail.slice(0, 500)}`);
    }
  }

  async upload(input: StorageUploadInput): Promise<{ key: string; url: string; bucket: string }> {
    const contentType = input.contentType.toLowerCase();
    const isDocument = ALLOWED_DOCUMENT_MIME_TYPES.has(contentType);
    if (!ALLOWED_MEDIA_MIME_TYPES.has(contentType) && !isDocument) throw new Error(`MIME no permitido: ${contentType}.`);
    if (input.body.length === 0) throw new Error('El archivo está vacío.');
    const maxBytes = isDocument ? MAX_DOCUMENT_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
    if (input.body.length > maxBytes) throw new Error('El archivo excede el límite máximo permitido.');
    await this.request('PUT', input.key, input.body, contentType);
    return { key: input.key, url: `r2://${this.uploadBucket}/${input.key}`, bucket: this.uploadBucket };
  }

  async delete(key: string, bucketOverride = this.uploadBucket): Promise<void> { await this.request('DELETE', key, undefined, undefined, bucketOverride); }
}

let mediaAdapter: CloudflareR2StorageAdapter | null = null;
let mediaKitExportAdapter: CloudflareR2StorageAdapter | null = null;

/** Existing catalogue media remains in the shared read/source bucket. */
export function getStorageAdapter(): StorageAdapter {
  return mediaAdapter ??= new CloudflareR2StorageAdapter('R2_BUCKET_NAME', 'R2_UPLOAD_BUCKET_NAME');
}

/** Media Kit documents are written to an environment-isolated bucket. */
export function getMediaKitExportStorageAdapter(): StorageAdapter {
  // Never fall back to the shared catalogue bucket: exports require an explicit
  // environment-scoped bucket and fail closed until it is provisioned.
  return mediaKitExportAdapter ??= new CloudflareR2StorageAdapter('R2_EXPORTS_BUCKET_NAME', 'R2_EXPORTS_BUCKET_NAME');
}

).test(key);
}

export function createAssetKey(canonicalId: string, mimeType: string, role: 'cover' | 'gallery' = 'gallery'): string {
  const extension = EXTENSIONS[mimeType.toLowerCase()];
  if (!extension) throw new Error(`MIME no permitido: ${mimeType}.`);
  const safeId = canonicalId.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `soporte/${safeId}/${role}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${extension}`;
}

export { MAX_UPLOAD_BYTES };
