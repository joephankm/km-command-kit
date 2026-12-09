import { wrapText } from '../../common/textUtils';
import type { MakeBlockOptions, TextLines } from '../../types/markupTypes';
import { makeBlank } from './blank';
import { genLineBag, genLineWrapper } from '../helpers/lineHelpers';

/**
 * Formats text blocks for presentation.
 *
 * Supports:
 * - Multiple paragraphs, wrapping, and alignment.
 * - Line prefixes and suffixes, left and right indents, and surrounding blank lines.
 * - Returning a string or an array of lines.
 *
 * @example `parse the input now`, `{ width: 12, align: 'right' }` =>
 * `   parse the\n   input now`, or with `asArray`, `['   parse the', '   input now']`
 */
export const makeBlock = <AsArray extends boolean = false>(
  text: string | string[],
  options: MakeBlockOptions<AsArray> = {}
): TextLines<AsArray> => {
  const wrapper = genLineWrapper(options);
  const lineBag = genLineBag(options, wrapper.line);
  const between = options.spaceBetween ? makeBlank(options.spaceBetween, { asArray: true }) : undefined;

  const paragraphs = typeof text === 'string' ? text.split('\n') : text;

  // The text wraps within what the prefixes and suffix leave.
  const contentWidth = options.width ? options.width - wrapper.width() : 0;

  for (let index = 0; index < paragraphs.length; index++) {
    const paragraph = paragraphs[index]!;

    if (between && index > 0) lineBag.push(between, true);

    if (options.width) {
      lineBag.push(wrapText(paragraph, { width: contentWidth, align: options.align, formatLine: wrapper.line }), true);
    } else {
      lineBag.push(paragraph);
    }
  }

  return lineBag.getAll();
};
