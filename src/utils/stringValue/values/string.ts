import { STRING_PATTERNS } from '../constants/validationPatterns';
import type { StrValueDriver, StrValueStringOptions } from '../types/stringValueTypes';

/**
 * Validate a string against string options.
 *
 * Supports:
 * - Allowed values from `enumOf` or `oneOf`, with `enumOf` taking priority.
 * - A preset or regular-expression pattern check.
 *
 * Return `true` when all configured checks pass, or an `Error` on the first failure.
 */
const validate = (value: string, options: StrValueStringOptions): true | Error => {
  // Prefer enum values when both allowed-value options are provided.
  const allowed = options.enumOf ? Object.values(options.enumOf) : options.oneOf;

  if (allowed && !allowed.includes(value)) {
    return new Error(`The value must be one of ${allowed.join(', ')}`);
  }

  if (options.pattern !== undefined) {
    const { pattern } = options;

    const regExp = typeof pattern === 'string' ? STRING_PATTERNS[pattern] : pattern;

    // Use search so global regular expressions start from the beginning on every validation.
    if (value.search(regExp) === -1) {
      return new Error(
        typeof pattern === 'string'
          ? `The value must be a valid ${pattern}`
          : `The value must match the pattern ${regExp.source}`
      );
    }
  }

  return true;
};

export default { validate } satisfies StrValueDriver<StrValueStringOptions, string>;
