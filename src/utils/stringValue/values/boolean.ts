import type { StrValueBooleanForm, StrValueBooleanOptions, StrValueDriver } from '../types/stringValueTypes';

/**
 * String representations for each boolean state.
 */
const BOOLEAN_FORMS: Record<StrValueBooleanForm, { true: string; false: string }> = {
  trueFalse: { true: 'true', false: 'false' },
  oneZero: { true: '1', false: '0' },
  yesNo: { true: 'yes', false: 'no' },
  tF: { true: 't', false: 'f' },
  yN: { true: 'y', false: 'n' },
};

/**
 * Boolean forms accepted when no `allowed` option is provided.
 */
const DEFAULT_BOOLEAN_FORMS: readonly StrValueBooleanForm[] = ['trueFalse', 'oneZero'];

/**
 * Validate a string against boolean options.
 *
 * Supports:
 * - The configured boolean forms, compared without regard to letter case.
 * - An `Error` listing the accepted forms when the value does not match.
 */
const validate = (value: string, options: StrValueBooleanOptions): true | Error => {
  const forms = (options.allowed ?? DEFAULT_BOOLEAN_FORMS).map(form => BOOLEAN_FORMS[form]);

  // Compare boolean forms without regard to letter case.
  const lowerValue = value.toLowerCase();

  if (!forms.some(form => form.true === lowerValue || form.false === lowerValue)) {
    return new Error(`The value must be one of ${forms.flatMap(form => [form.true, form.false]).join(', ')}`);
  }

  return true;
};

/**
 * Convert a validated boolean string to its requested result type.
 */
const parse = (value: string, options: StrValueBooleanOptions): boolean | string => {
  if (!options.toBoolean) {
    return value;
  }

  // Validation ensures the value matches one of the configured true or false forms.
  const lowerValue = value.toLowerCase();

  return Object.values(BOOLEAN_FORMS).some(form => form.true === lowerValue);
};

export default { validate, parse } satisfies StrValueDriver<StrValueBooleanOptions, boolean | string>;
