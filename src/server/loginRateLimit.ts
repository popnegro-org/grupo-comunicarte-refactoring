import { createHmac } from 'node:crypto';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

type QueryResult = { rows: Array<{ attempt_count: number | string }> };
type Queryable = { query: (sql: string, values?: unknown[]) => Promise<QueryResult> };

/**
 * Distributed, atomic login limiter. The table is provisioned only by the
 * reviewed SQL migration; request handling never performs schema changes.
 * IPs are HMACed before persistence. Database errors deliberately propagate.
 */
export type RateLimitPolicy = {
  scope?: string;
  windowMs?: number;
  maxAttempts?: number;
};

/**
 * Distributed, atomic request limiter. Scoped HMAC keys isolate public contact
 * submissions from administrator login attempts; raw IPs are never persisted.
 */
export async function allowRateLimitAttempt(
  database: Queryable,
  clientKey: string,
  secret: string,
  policy: RateLimitPolicy = {},
  now = Date.now(),
): Promise<boolean> {
  if (!secret) throw new Error('A secret is required to hash rate-limit keys.');
  const windowMs = policy.windowMs ?? WINDOW_MS;
  const maxAttempts = policy.maxAttempts ?? MAX_ATTEMPTS;
  const scopedKey = policy.scope ? `${policy.scope}:${clientKey || 'unknown'}` : (clientKey || 'unknown');
  const ipHash = createHmac('sha256', secret).update(scopedKey).digest('hex');
  const result = await database.query(
    `INSERT INTO admin_login_attempts (ip_hash, attempt_count, window_started_at, updated_at)
     VALUES ($1, 1, $2, $2)
     ON CONFLICT (ip_hash) DO UPDATE SET
       attempt_count = CASE
         WHEN admin_login_attempts.window_started_at <= $2 - $3 THEN 1
         ELSE admin_login_attempts.attempt_count + 1
       END,
       window_started_at = CASE
         WHEN admin_login_attempts.window_started_at <= $2 - $3 THEN $2
         ELSE admin_login_attempts.window_started_at
       END,
       updated_at = $2
     RETURNING attempt_count`,
    [ipHash, now, windowMs],
  );

  return Number(result.rows[0]?.attempt_count ?? maxAttempts + 1) <= maxAttempts;
}

/** Backwards-compatible administrator login policy and HMAC key. */
export async function allowLoginAttempt(
  database: Queryable,
  ip: string,
  secret: string,
  now = Date.now(),
): Promise<boolean> {
  return allowRateLimitAttempt(database, ip, secret, { windowMs: WINDOW_MS, maxAttempts: MAX_ATTEMPTS }, now);
}

export const loginRateLimitPolicy = Object.freeze({
  windowMs: WINDOW_MS,
  maxAttempts: MAX_ATTEMPTS,
});
