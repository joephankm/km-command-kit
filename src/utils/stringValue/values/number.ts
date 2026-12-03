import type { StrValueDriver, StrValueNumberOptions } from '../types/stringValueTypes';

/**
 * Validate a string against number options.
 *
 * Supports:
 * - Finite numbers and integer-only values.
 * - Exclusive `less` and `greater` limits, plus inclusive `min` and `max` limits.
 * - An `Error` describing the first failed check.
 */
const validate = (value: string, options: StrValueNumberOptions): true | Error => {
  const numberValue = Number(value);

  // Reject blank items even though Number('') evaluates to zero.
  if (value === '' || !Number.isFinite(numberValue)) {
    return new Error('The value must be a number');
  }

  const { isInteger, less, greater, min, max } = options;

  if (isInteger && !Number.isInteger(numberValue)) {
    return new Error('The value must be an integer');
  }

  // Prefer the exclusive upper limit when both upper limits are provided.
  if (less !== undefined) {
    if (numberValue >= less) {
      return new Error(`The value must be less than ${less}`);
    }
  } else if (max !== undefined && numberValue > max) {
    return new Error(`The value must be at most ${max}`);
  }

  // Prefer the exclusive lower limit when both lower limits are provided.
  if (greater !== undefined) {
    if (numberValue <= greater) {
      return new Error(`The value must be greater than ${greater}`);
    }
  } else if (min !== undefined && numberValue < min) {
    return new Error(`The value must be at least ${min}`);
  }

  return true;
};

/**
 * Convert a validated numeric string to its requested result type.
 */
const parse = (value: string, options: StrValueNumberOptions): number | string =>
  options.toNumber ? Number(value) : value;

export default { validate, parse } satisfies StrValueDriver<StrValueNumberOptions, number | string>;
