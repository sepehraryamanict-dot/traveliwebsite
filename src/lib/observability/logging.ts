export function redact(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[REDACTED]';
  if (Array.isArray(value)) return value.map(item => redact(item, depth + 1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /password|secret|token|cookie|authorization|signature|email|address|body|url|name/i.test(key) ? '[REDACTED]' : redact(item, depth + 1)]));
  if (typeof value === 'string' && (/postgres(?:ql)?:\/\//i.test(value) || /[\w.+-]+@[\w.-]+\.[a-z]+/i.test(value))) return '[REDACTED]';
  return value;
}
export function correlationId(input: string | null): string { return input && /^[a-zA-Z0-9_-]{1,64}$/.test(input) ? input : crypto.randomUUID(); }
export function logEvent(level: 'info' | 'error', event: string, fields: Record<string, unknown>) {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...redact(fields) as object });
  if (level === 'error') console.error(line); else console.info(line);
}
