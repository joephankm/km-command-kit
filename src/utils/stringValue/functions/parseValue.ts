import type { StrValueCommonOptions, StrValueDriver } from '../types/stringValueTypes';
import { splitArray } from '../common/array';
import { validateMultipleRequired, validateRequired } from '../common/required';

/**
 * Parsed value shape determined by the `multiple` option.
 */
type IsMultiple<O extends StrValueCommonOptions, T> = O extends { multiple: true } ? T[] : T;

/**
 * Parsed value presence determined by the `required` option.
 */
type IsRequired<O extends StrValueCommonOptions, T> = O extends { required: true } ? T : T | undefined;

/**
 * Possible result of parsing one configured value.
 */
type ParsedItem<O extends StrValueCommonOptions, T> = IsRequired<O, IsMultiple<O, T>> | Error;

/**
 * Process one string value according to its options and type driver.
 *
 * Supports:
 * - Required values and fallbacks.
 * - Single values or comma-separated items with count checks.
 * - Per-item validation, parsing, and combined validation errors.
 */
export const handleStringValue = <O extends StrValueCommonOptions, T = string>(
  value: string | undefined,
  options: O,
  { validate, parse }: StrValueDriver<NoInfer<O>, T>
): ParsedItem<O, T> => {
  type Return = ParsedItem<O, T>;

  const val = value?.trim();
  const [valid, result] = validateRequired(val, options);

  if (!valid) return result as Return;

  if (options.multiple) {
    const values = splitArray(val!);
    const [countValid, countError] = validateMultipleRequired(values, options);

    if (!countValid) return countError;

    if (validate) {
      const errorMessages: string[] = [];

      // Check every item so the result can report each validation failure.
      for (const item of values) {
        const checked = validate(item, options);
        if (checked !== true) errorMessages.push(checked.message);
      }

      // Combine item errors into one message with a failure count.
      if (errorMessages.length) {
        return new Error(
          [
            `${errorMessages.length} of the items ${errorMessages.length === 1 ? 'is' : 'are'} not valid:`,
            ...errorMessages,
          ].join('\n')
        );
      }
    }

    // Keep the original item strings when the driver does not define a parser.
    return (parse ? values.map(item => parse(item, options)) : (values as T[])) as Return;
  }

  if (validate) {
    const checked = validate(val!, options);
    if (checked !== true) return checked;
  }

  return (parse ? parse(val!, options) : (val! as T)) as Return;
};
