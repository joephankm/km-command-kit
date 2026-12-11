/**
 * Validate the presence of a single value.
 */
export const validateRequired = <D = undefined>(
  value: string | readonly string[] | undefined,
  options: { required?: boolean; default?: D }
): [valid: true] | [valid: false, result: Error | D | undefined] => {
  // An empty array is missing, the same as an empty string.
  if (value?.length) {
    return [true];
  }

  return [false, options.required ? new Error('The value is required') : options.default];
};

/**
 * Validate the presence and item count of a multiple value.
 */
export const validateMultipleRequired = (
  values: readonly string[],
  options: { minCount?: number; maxCount?: number }
): [valid: true] | [valid: false, result: Error] => {
  // [NOTE]: Since `validateRequired` handles checking empty before the value is split into items, we can skip it here.
  const { minCount, maxCount } = options;

  if (minCount !== undefined && values.length < minCount) {
    return [false, new Error(`The value must have at least ${minCount} item${minCount === 1 ? '' : 's'}`)];
  }

  if (maxCount !== undefined && values.length > maxCount) {
    return [false, new Error(`The value must have at most ${maxCount} item${maxCount === 1 ? '' : 's'}`)];
  }

  return [true];
};
