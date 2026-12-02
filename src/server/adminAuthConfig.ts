export interface AdminAuthEnvironment {
  ADMIN_USER?: string;
  /** Legacy variable retained in the type only during deployment cleanup; never accepted. */
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  JWT_SECRET?: string;
  ADMIN_SECRET?: string;
}

const SCRYPT_HASH_PATTERN = /^scrypt\$16384\$[a-f0-9]{32}\$[a-f0-9]{128}$/i;

/**
 * Admin credentials are required only by protected admin routes.
 * Public routes (health, contact and the public catalog) must remain
 * bootable when the admin dashboard is intentionally disabled.
 * A correctly encoded scrypt hash is mandatory; plaintext is never accepted.
 */
export function hasAdminAuthConfiguration(env: AdminAuthEnvironment): boolean {
  return Boolean(
    env.ADMIN_USER?.trim() &&
    env.ADMIN_PASSWORD_HASH &&
    SCRYPT_HASH_PATTERN.test(env.ADMIN_PASSWORD_HASH) &&
    (env.JWT_SECRET || env.ADMIN_SECRET),
  );
}
