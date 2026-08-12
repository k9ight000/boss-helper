const SENSITIVE_KEY =
  /(?:api[-_]?key|access[-_]?token|authorization|cookie|password|secret|extra[-_]?headers?|zp[-_]?token|bst)/i
const SENSITIVE_TEXT =
  /((?:api[-_]?key|access[-_]?token|authorization|cookie|password|secret|zp[-_]?token|bst)\s*[:=]\s*)(["']?)[^,\s"']+\2/gi
const BEARER_TOKEN = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi
const MAX_STRING_LENGTH = 240
const MAX_ARRAY_ITEMS = 40
const MAX_OBJECT_KEYS = 80

export function redactText(value: string): string {
  const redacted = value
    .replace(SENSITIVE_TEXT, '$1[REDACTED]')
    .replace(BEARER_TOKEN, 'Bearer [REDACTED]')
  if (redacted.length <= MAX_STRING_LENGTH) return redacted
  return `${redacted.slice(0, MAX_STRING_LENGTH)}…[TRUNCATED]`
}

export function redactSensitive(value: unknown, key?: string, depth = 0): unknown {
  if (key && SENSITIVE_KEY.test(key)) return '[REDACTED]'
  if (value == null || typeof value === 'number' || typeof value === 'boolean') return value
  if (typeof value === 'string') return redactText(value)
  if (depth >= 4) return '[TRUNCATED]'
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => redactSensitive(item, undefined, depth + 1))
  }
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, MAX_OBJECT_KEYS)
        .map(([entryKey, entryValue]) => [
          entryKey,
          redactSensitive(entryValue, entryKey, depth + 1),
        ]),
    )
  }
  return typeof value === 'symbol' ? value.toString() : '[UNSUPPORTED]'
}

export function summarizeRequest(url: string, init?: RequestInit) {
  let pathname = url
  try {
    const parsed = new URL(url)
    pathname = `${parsed.origin}${parsed.pathname}`
  } catch {
    pathname = redactText(url)
  }
  return {
    method: init?.method ?? 'GET',
    url: pathname,
    headerKeys: init?.headers
      ? Array.from(new Headers(init.headers).keys()).map((key) => key.toLowerCase())
      : [],
    hasBody: init?.body != null,
  }
}

export function summarizeMessages(value: unknown) {
  if (!Array.isArray(value)) return { count: 0, types: [] as string[] }
  return {
    count: value.length,
    types: value.map((item) => {
      if (!item || typeof item !== 'object') return typeof item
      const type = (item as Record<string, unknown>).type
      return typeof type === 'string' ? type : type == null ? 'object' : typeof type
    }),
  }
}
