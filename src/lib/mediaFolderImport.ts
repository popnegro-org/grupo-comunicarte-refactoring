export interface FolderMediaCandidate {
  path: string;
  filename: string;
  size: number;
  mimeType: string;
}

export interface FolderMediaMapping {
  canonicalId: string | null;
  status: 'automatic' | 'needs_review';
  reason: 'matched_folder' | 'missing_support_folder' | 'ambiguous_support_folders' | 'unsafe_path';
}

/** Resolve only an exact canonical ID folder segment; never infer from filenames. */
export function resolveFolderMediaMapping(
  relativePath: string,
  canonicalIds: readonly string[],
): FolderMediaMapping {
  const normalized = relativePath.replace(/\\/g, '/');
  const segments = normalized.split('/');
  if (
    !normalized ||
    normalized.startsWith('/') ||
    segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.includes('\0'))
  ) {
    return { canonicalId: null, status: 'needs_review', reason: 'unsafe_path' };
  }

  const known = new Set(canonicalIds);
  const matches = segments.filter((segment) => known.has(segment));
  if (matches.length === 1) {
    return { canonicalId: matches[0], status: 'automatic', reason: 'matched_folder' };
  }
  if (matches.length > 1) {
    return { canonicalId: null, status: 'needs_review', reason: 'ambiguous_support_folders' };
  }
  return { canonicalId: null, status: 'needs_review', reason: 'missing_support_folder' };
}

export const FOLDER_IMPORT_LIMITS = {
  maxFiles: 100,
  maxFileBytes: 10 * 1024 * 1024,
  maxTotalBytes: 500 * 1024 * 1024,
} as const;

export const FOLDER_IMPORT_MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

export function resolveFolderImportMime(fileName: string, browserMimeType: string): string | null {
  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const extensionMime = FOLDER_IMPORT_MIME_BY_EXTENSION[extension];
  if (!extensionMime) return null;
  if (browserMimeType && browserMimeType !== extensionMime) return null;
  return extensionMime;
}
