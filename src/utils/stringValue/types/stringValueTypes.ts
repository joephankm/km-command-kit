/**
 * Parsed value type selected for an input string.
 */
export type StrValueType = 'string' | 'number' | 'boolean';

/**
 * Accepted string representations of boolean values.
 */
export type StrValueBooleanForm = 'trueFalse' | 'oneZero' | 'yesNo' | 'tF' | 'yN';

/**
 * Accepted string forms of multiple values.
 */
export type StrValueArrayForm = 'separator' | 'json';

/**
 * Names of the built-in string validation patterns.
 */
export type StrValuePatternPreset = 'email' | 'phone';

/**
 * Shared validation and parsing options.
 */
export type StrValueCommonOptions = {
  /**
   * Whether missing input is invalid.
   */
  required?: boolean;
  /**
   * Fallback parsed value for missing input when it is not required.
   */
  default?: unknown;
  /**
   * Whether the input contains multiple items and produces an array.
   */
  multiple?: boolean;
  /**
   * Minimum accepted item count for a multiple value.
   */
  minCount?: number;
  /**
   * Maximum accepted item count for a multiple value.
   */
  maxCount?: number;
};

/**
 * Validation and parsing hooks for one value type.
 */
export type StrValueDriver<O extends StrValueCommonOptions, T> = {
  /**
   * Checks one item against the value options, returning `true` or an `Error`.
   */
  validate?(this: void, value: string, options: O): true | Error;
  /**
   * Parses one validated item into its result type.
   */
  parse?(this: void, value: string, options: O): T;
};

/**
 * Constraints for values parsed as strings.
 */
export type StrValueStringOptions = StrValueCommonOptions & {
  /**
   * String enum whose values are allowed; takes priority over `oneOf`.
   */
  enumOf?: Record<string, string>;
  /**
   * List of allowed string values.
   */
  oneOf?: readonly string[];
  /**
   * Pattern the string must match, as a regular expression or built-in pattern name.
   */
  pattern?: RegExp | StrValuePatternPreset;
};

/**
 * Result type for one parsed string value.
 */
export type StrValueParsedString<O extends StrValueStringOptions> = O extends {
  enumOf: infer E extends Record<string, string>;
}
  ? E[keyof E]
  : string;

/**
 * Constraints and output settings for numeric values.
 */
export type StrValueNumberOptions = StrValueCommonOptions & {
  /**
   * Whether the value must be an integer.
   */
  isInteger?: boolean;
  /**
   * Exclusive upper limit; takes priority over `max`.
   */
  less?: number;
  /**
   * Exclusive lower limit; takes priority over `min`.
   */
  greater?: number;
  /**
   * Inclusive lower limit.
   */
  min?: number;
  /**
   * Inclusive upper limit.
   */
  max?: number;
  /**
   * Whether the parsed result is converted to a `number`.
   */
  toNumber?: boolean;
};

/**
 * Result type for one parsed numeric value.
 */
export type StrValueParsedNumber<O extends StrValueNumberOptions> = O extends { toNumber: true } ? number : string;

/**
 * Accepted forms and output settings for boolean values.
 */
export type StrValueBooleanOptions = StrValueCommonOptions & {
  /**
   * Boolean string forms accepted for the input.
   *
   * @default `['trueFalse', 'oneZero']`
   */
  allowed?: readonly StrValueBooleanForm[];
  /**
   * Whether the parsed result is converted to a `boolean`.
   */
  toBoolean?: boolean;
};

/**
 * Result type for one parsed boolean value.
 */
export type StrValueParsedBoolean<O extends StrValueBooleanOptions> = O extends { toBoolean: true } ? boolean : string;

/**
 * Maps each value type to its type-specific options.
 */
type StrValueOptionsMapping = {
  string: StrValueStringOptions;
  number: StrValueNumberOptions;
  boolean: StrValueBooleanOptions;
};

/**
 * Options for one value, discriminated by its type.
 */
export type StrValueParsedOptions = {
  [T in StrValueType]: (T extends 'string' ? { type?: T } : { type: T }) & StrValueOptionsMapping[T];
}[StrValueType];

/**
 * Definition shared by every value a `makeStringValue` util parses.
 */
export type StrValueDefinition = {
  /**
   * Whether a multiple value can be given as an array of items, used without being split.
   */
  allowArray?: boolean;
  /**
   * String form a multiple value given as one string is read in.
   *
   * @default `'separator'`
   */
  arrayForm?: StrValueArrayForm;
  /**
   * Separator between the items of a multiple value in the `'separator'` form.
   *
   * @default `','`
   */
  arraySeparator?: string;
};

/**
 * Result type for one parsed item.
 */
type StrValueParsedItem<O extends StrValueParsedOptions> = O extends infer N extends {
  type: 'number';
} & StrValueNumberOptions
  ? StrValueParsedNumber<N>
  : O extends infer N extends { type: 'boolean' } & StrValueBooleanOptions
    ? StrValueParsedBoolean<N>
    : StrValueParsedString<O>;

/**
 * Result type for one parsed value, including multiple items.
 */
type StrValueParsedValue<O extends StrValueParsedOptions> = O extends { multiple: true }
  ? StrValueParsedItem<O>[]
  : StrValueParsedItem<O>;

/**
 * Possible parsed result for a configured value.
 */
export type StrValueParsed<O extends StrValueParsedOptions> =
  StrValueParsedValue<O> | (O extends { required: true } ? never : O extends { default: unknown } ? never : undefined);

/**
 * Value options with the fallback typed to the parsed result.
 */
export type StrValueTypedOptions<O extends StrValueParsedOptions> = O & {
  default?: O extends { multiple: true } ? readonly StrValueParsedItem<O>[] : StrValueParsedItem<O>;
};

/**
 * Input of one value, as a string, or as an array of items for a multiple value when the
 * definition allows arrays.
 */
export type StrValueInput<D extends StrValueDefinition, O extends StrValueParsedOptions> =
  | string
  | (D extends { allowArray: true } ? (O extends { multiple: true } ? readonly string[] : never) : never)
  | undefined;

/**
 * Per-key options for parsing an object of string values.
 */
export type StrValueObjectOptions<D extends Record<string, StrValueParsedOptions>> = {
  [K in keyof D]: StrValueTypedOptions<D[K]>;
};

/**
 * Parsed values keyed by their option names.
 */
export type StrValueParsedObject<D extends Record<string, StrValueParsedOptions>> = {
  [K in keyof D]: StrValueParsed<D[K]>;
};

/**
 * Success state, parsed values, and per-key errors from object parsing.
 */
export type StrValueParseObjectResult<D extends Record<string, StrValueParsedOptions>> =
  | { success: true; values: StrValueParsedObject<D>; errors: Partial<Record<keyof D, Error>> }
  | { success: false; values: Partial<StrValueParsedObject<D>>; errors: Partial<Record<keyof D, Error>> };

/**
 * Validity state and error details from value validation.
 */
export type StrValueValidateResult = { valid: true; error?: undefined } | { valid: false; error: Error };
