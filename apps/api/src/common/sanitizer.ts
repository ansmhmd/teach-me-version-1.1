import sanitizeHtml from 'sanitize-html';

const STRIP_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: 'discard',
};

const SAFE_HTML_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: 'escape',
};

export function sanitizeText(input: string): string {
  if (typeof input !== 'string') return '';
  return sanitizeHtml(input, STRIP_OPTIONS).trim();
}

export function sanitizeField<T extends Record<string, any>>(obj: T, fields: string[]): Partial<T> {
  const sanitized: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    if (typeof value === 'string' && fields.includes(key)) {
      sanitized[key] = sanitizeText(value);
    } else if (value !== undefined && value !== null) {
      sanitized[key] = value;
    }
  }
  return sanitized as Partial<T>;
}

export function sanitizeSearchQuery(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[%_\\]/g, '\\$&')
    .replace(/[<>'"]/g, '')
    .trim()
    .slice(0, 200);
}
