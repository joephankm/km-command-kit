import type { MarkupOptions, TextLines } from '../../types/markupTypes';

/**
 * Options for blank lines: whether they come back as an array.
 */
type MakeBlankOptions<AsArray extends boolean> = Pick<MarkupOptions<AsArray>, 'asArray'>;

/**
 * Adds vertical spacing to formatted text.
 *
 * Supports:
 * - A requested number of blank lines.
 * - Returning them as newline characters or as an array of empty lines.
 *
 * @example `3` => `\n\n\n`, or with `asArray`, `['', '', '']`
 */
export const makeBlank = <AsArray extends boolean = false>(
  count: number = 1,
  { asArray }: MakeBlankOptions<AsArray> = {}
): TextLines<AsArray> => {
  if (count === 1) return (asArray ? [''] : '\n') as TextLines<AsArray>;
  return (asArray ? new Array<string>(count).fill('') : '\n'.repeat(count)) as TextLines<AsArray>;
};
