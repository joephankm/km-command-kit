import makeStringValue from '../../stringValue/makeStringValue';

/**
 * The string value util every parse shares, made on the first call of `getStringValue`.
 */
let stringValue: ReturnType<typeof makeStringValue<{ allowArray: true }>> | undefined;

/**
 * Get the string value util that takes an array as the items of a multiple value.
 */
export const getStringValue = () => {
  // The first call makes the util, and every later call returns the same one.
  stringValue ??= makeStringValue({ allowArray: true });

  return stringValue;
};
