export interface AdminAuthEnvironment {
  ADMIN_USER?: string;
  /** Legacy variable retained only to assert that plaintext is never accepted. */
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  /** Dedicated signing key for admin sessions; never fall back to JWT_SECRET. */
  ADMIN_SECRET?: string;
}

const SCRYPT_HASH_PATTERN = /^scrypt\$16384\$[a-f0-9]{32}\$[a-f0-9]{128}$/i;

/**
 * Admin routes remain disabled unless the username, scrypt password hash and
 * dedicated admin signing secret are configured. Public routes stay available.
 */
export function hasAdminAuthConfiguration(env: AdminAuthEnvironment): boolean {
  return Boolean(
    env.ADMIN_USER?.trim() &&
    env.ADMIN_PASSWORD_HASH &&
    SCRYPT_HASH_PATTERN.test(env.ADMIN_PASSWORD_HASH) &&
    env.ADMIN_SECRET?.trim(),
  );
}
