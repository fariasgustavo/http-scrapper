import { RedactionConfig } from '../types';

const DEFAULT_REDACTED_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-csrf-token',
  'x-xsrf-token',
];

/**
 * Redact sensitive headers from an object
 */
export function redactHeaders(
  headers: Record<string, string>,
  config: RedactionConfig
): Record<string, string> {
  if (!config.enabled) {
    return headers;
  }
  
  const redacted: Record<string, string> = {};
  const headersToRedact = new Set([
    ...DEFAULT_REDACTED_HEADERS,
    ...config.headers,
  ].map(h => h.toLowerCase()));
  
  for (const [key, value] of Object.entries(headers)) {
    if (headersToRedact.has(key.toLowerCase())) {
      redacted[key] = '[REDACTED]';
    } else {
      redacted[key] = value;
    }
  }
  
  return redacted;
}

/**
 * Return postData unchanged (no redaction applied)
 * Note: Only headers are redacted, not request payloads (body/formdata/query params)
 */
export function redactPostData(
  postData: string | null,
  config: RedactionConfig
): string | null {
  // Always return original postData - payloads are not redacted
  return postData;
}

