const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

export const text = {
  check: (value) => typeof value === 'string' && value.trim() !== '',
  message: 'must be a non-empty string',
};
export const number = { check: isNumber, message: 'must be a number' };
export const nonNegative = {
  check: (value) => isNumber(value) && value >= 0,
  message: 'must be a number, 0 or more',
};
export const positive = {
  check: (value) => isNumber(value) && value > 0,
  message: 'must be a number above 0',
};
export const oneOf = (values) => ({
  check: (value) => values.includes(value),
  message: `must be one of: ${values.join(', ')}`,
});
