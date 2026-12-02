import { scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LENGTH = 64;

/**
 * Verify only the encoded scrypt credential.
 * Format: scrypt$16384$<32-char-salt-hex>$<128-char-hash-hex>
 * Plaintext credentials are deliberately unsupported.
 */
export function verifyAdminPassword(candidate: string, encodedHash?: string): boolean {
  if (typeof encodedHash !== 'string') return false;

  const [scheme, cost, saltHex, hashHex, extra] = encodedHash.split('$');
  if (
    scheme !== 'scrypt' ||
    cost !== String(SCRYPT_N) ||
    extra !== undefined ||
    !/^[a-f0-9]{32}$/i.test(saltHex || '') ||
    !/^[a-f0-9]{128}$/i.test(hashHex || '')
  ) return false;

  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = scryptSync(candidate, Buffer.from(saltHex, 'hex'), SCRYPT_KEY_LENGTH, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: 64 * 1024 * 1024,
    });
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
