import { handleStringValue } from './functions/parseValue';

// VALUES
import booleanDriver from './values/boolean';
import numberDriver from './values/number';
import stringDriver from './values/string';

// TYPES
import type {
  StrValueCommonOptions,
  StrValueDriver,
  StrValueObjectOptions,
  StrValueParsed,
  StrValueParseObjectResult,
  StrValueParsedObject,
  StrValueParsedOptions,
  StrValueType,
  StrValueTypedOptions,
  StrValueValidateResult,
} from './types/stringValueTypes';

/**
 * Value driver mapping.
 */
const DRIVERS: Record<StrValueType, StrValueDriver<StrValueCommonOptions, unknown>> = {
  string: stringDriver,
  number: numberDriver,
  boolean: booleanDriver,
};

/**
 * Init util.
 */
export default () => {
  /**
   * Parse a string according to its value options.
   */
  const parseValue = <const O extends StrValueParsedOptions>(
    value: string | undefined,
    options: StrValueTypedOptions<O>
  ): StrValueParsed<O> | Error =>
    handleStringValue(value, options, DRIVERS[options.type ?? 'string']) as StrValueParsed<O> | Error;

  /**
   * Validate a string without parsing it.
   */
  const validateValue = <const O extends StrValueParsedOptions>(
    value: string | undefined,
    options: StrValueTypedOptions<O>
  ): StrValueValidateResult => {
    const result = handleStringValue(value, options, { validate: DRIVERS[options.type ?? 'string'].validate });

    // A missing value passes when it is not required.
    return result instanceof Error ? { valid: false, error: result } : { valid: true };
  };

  /**
   * Parse an object of string inputs using per-key options.
   */
  const parseObject = <const D extends Record<string, StrValueParsedOptions>>(
    values: Partial<Record<keyof D, string>>,
    options: D & StrValueObjectOptions<D>
  ): StrValueParseObjectResult<D> => {
    const parsedValues = {} as StrValueParsedObject<D>;
    const errors: Partial<Record<keyof D, Error>> = {};

    // Use option keys as the result shape, ignore input keys without matching options.
    for (const key in options) {
      const result = parseValue(values[key], options[key]);

      if (result instanceof Error) {
        errors[key] = result;
      } else {
        parsedValues[key] = result;
      }
    }

    return { success: Object.keys(errors).length === 0, values: parsedValues, errors };
  };

  return { parseValue, validateValue, parseObject };
};
