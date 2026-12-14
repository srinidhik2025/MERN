function stripHtmlAndDangerousChars(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .trim();
}

/**
 * Recursively removes MongoDB operator keys ($gt, $ne, etc.) and dotted keys
 * to prevent NoSQL operator injection while preserving valid data.
 */
function sanitizeObject(input) {
  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const clean = {};
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObject(value);
    }
    return clean;
  }
  if (typeof input === 'string') {
    return input.replace(/\0/g, '').trim();
  }
  return input;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  stripHtmlAndDangerousChars,
  sanitizeObject,
  escapeRegex,
};
