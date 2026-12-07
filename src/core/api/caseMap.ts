/**
 * The server sends snake_case, the app models use camelCase.
 * These two helpers convert every key (deep), so a service never maps field by field.
 */
const toCamel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const toSnake = (k: string) => k.replace(/([A-Z])/g, '_$1').toLowerCase();

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date);

const convert = (value: unknown, fn: (k: string) => string): unknown => {
  if (Array.isArray(value)) {
    return value.map(v => convert(v, fn));
  }
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [fn(k), convert(v, fn)]));
  }
  return value;
};

export const camelizeKeys = <T = unknown>(value: unknown): T => convert(value, toCamel) as T;
export const snakeizeKeys = <T = unknown>(value: unknown): T => convert(value, toSnake) as T;
