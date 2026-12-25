export function isObjectId(value) {
  return typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);
}
