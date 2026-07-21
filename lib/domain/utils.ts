/** Reserved platform hosts that must never be matched as custom domains. */
const PLATFORM_HOSTS = new Set([
  'localhost',
  'aios.dev',
  'aiwebsiteos.com',
  'www.aiwebsiteos.com',
  'vercel.app',
  'netlify.app',
]);

const PLATFORM_HOST_SUFFIXES = ['.vercel.app', '.netlify.app'];

/**
 * Normalise a raw domain string for storage and comparison:
 * - lowercase
 * - strip http:// / https:// scheme
 * - strip trailing slash
 * - does NOT strip www (that's a separate concern)
 */
export function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

/**
 * Strip leading "www." for canonical comparison only.
 * The stored value retains the original (with or without www).
 */
export function stripWww(domain: string): string {
  return domain.replace(/^www\./, '');
}

/** Returns true if the domain looks like a valid hostname (basic check). */
export function isValidDomain(domain: string): boolean {
  const normalized = normalizeDomain(domain);
  // Must contain at least one dot and no spaces/invalid chars
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
    normalized
  );
}

/** Returns true if the domain is reserved and cannot be used as custom_domain. */
export function isReservedDomain(domain: string): boolean {
  const normalized = normalizeDomain(domain);
  if (PLATFORM_HOSTS.has(normalized) || PLATFORM_HOSTS.has(stripWww(normalized))) {
    return true;
  }
  return PLATFORM_HOST_SUFFIXES.some(suffix => normalized.endsWith(suffix));
}

/**
 * Extract and normalise the host from an incoming request.
 * Strips the port number for local dev (localhost:3000 → localhost).
 */
export function getRequestHost(request: Request): string {
  const raw =
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    '';
  return normalizeDomain(raw.split(':')[0]);
}

/** True if the host is the platform itself (not a custom domain). */
export function isPlatformHost(host: string): boolean {
  const normalized = normalizeDomain(host);
  if (!normalized || normalized === 'localhost') return true;
  if (PLATFORM_HOSTS.has(normalized) || PLATFORM_HOSTS.has(stripWww(normalized))) return true;
  return PLATFORM_HOST_SUFFIXES.some(suffix => normalized.endsWith(suffix));
}
