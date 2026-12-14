const net = require('net');
const env = require('../config/env');
const AppError = require('./AppError');

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

function isPrivateOrLocalHost(hostname) {
  const lower = (hostname || '').toLowerCase();
  if (
    lower === 'localhost' ||
    lower === 'localhost.localdomain' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }
  if (net.isIP(lower)) {
    return PRIVATE_IP_PATTERNS.some((rx) => rx.test(lower));
  }
  return false;
}

/**
 * Validates an external URL against SSRF rules and optional domain allowlist.
 * Blocks non-HTTP(S) schemes, private/loopback/metadata IPs, and unlisted domains.
 */
function validateExternalUrl(rawUrl, { enforceAllowlist = true } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError('Invalid URL format', 400, 'INVALID_URL');
  }

  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new AppError('Only HTTP and HTTPS URLs are permitted', 400, 'SSRF_BLOCKED_PROTOCOL');
  }

  if (parsed.username || parsed.password) {
    throw new AppError('Credentials in URLs are not permitted', 400, 'SSRF_BLOCKED_CREDENTIALS');
  }

  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new AppError('Private or internal network URLs are blocked', 400, 'SSRF_BLOCKED_HOST');
  }

  if (enforceAllowlist && env.allowedExternalDomains.length > 0) {
    const host = parsed.hostname.toLowerCase();
    const allowed = env.allowedExternalDomains.some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
    if (!allowed) {
      throw new AppError(
        `External domain "${host}" is not on the approved allowlist`,
        400,
        'SSRF_DOMAIN_NOT_ALLOWLISTED'
      );
    }
  }

  return parsed.toString();
}

module.exports = { validateExternalUrl, isPrivateOrLocalHost };
