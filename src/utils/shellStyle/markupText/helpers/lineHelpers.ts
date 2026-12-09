import { stripStyles } from '../../common/styleExcapeUtils';
import type { MarkupOptions, TextLines } from '../../types/markupTypes';
import { makeBlank } from '../structures/blank';

/**
 * Options for collecting lines: the blank lines around them, and whether they come back as an
 * array.
 */
type LineBagOptions<AsArray extends boolean> = Pick<MarkupOptions<AsArray>, 'spaceBefore' | 'spaceAfter' | 'asArray'>;

/**
 * Functions that collect formatted lines and return them.
 */
type LineBag<AsArray extends boolean> = {
  /** Add a line, or several, after the ones collected so far. */
  push: (lines: string | string[], noWrap?: boolean) => void;
  /** Return the collected lines, with the blank lines after them, as a string or an array. */
  getAll: () => TextLines<AsArray>;
};

/**
 * [UTIL] Make the functions that collect formatted lines between their blank lines before and after.
 *
 * @example `{ spaceBefore: 1 }`, then `push('parse')` and `getAll()` => `\nparse`
 */
export const genLineBag = <AsArray extends boolean = false>(
  { spaceBefore, spaceAfter, asArray }: LineBagOptions<AsArray>,
  wrapFunc?: (line: string) => string
): LineBag<AsArray> => {
  const lines: string[] = spaceBefore ? makeBlank(spaceBefore, { asArray: true }) : [];

  return {
    push: (newLines, noWrap) => {
      if (Array.isArray(newLines)) {
        lines.push(...(wrapFunc && !noWrap ? newLines.map(wrapFunc) : newLines));
      } else {
        lines.push(wrapFunc && !noWrap ? wrapFunc(newLines) : newLines);
      }
    },
    getAll: () => {
      if (spaceAfter) lines.push(...makeBlank(spaceAfter, { asArray: true }));

      return (asArray ? lines : lines.join('\n')) as TextLines<AsArray>;
    },
  };
};

/**
 * Options for wrapping a line: the indents and the text set before and after it.
 */
export type LineWrapperOptions<Value = unknown> = Pick<
  MarkupOptions,
  'width' | 'indent' | 'rightIndent' | 'linePrefix' | 'lineSuffix' | 'style'
> & {
  /** Text set after the indent, right before the content. */
  contentPrefix?: string;
  /**
   * Text set in place of `contentPrefix` on the first line, or a function that makes it from a
   * value.
   */
  firstContentPrefix?: string | ((value: Value) => string);
};

/**
 * Functions that set content within the indents, prefixes, and suffix of a line wrapper.
 */
export type LineWrapper<Value = unknown> = {
  /** Set a line, already fitted to the width, within the prefixes and suffix. */
  line: (text: string) => string;
  /**
   * Set the first line, already fitted to the width, within the first-line prefixes and suffix. The
   * value is passed to `firstContentPrefix` when it is a function.
   */
  firstLine: (text: string, value?: Value) => string;
  /**
   * Width of the prefixes and suffix set around a line, or around the first line. The value is
   * passed to `firstContentPrefix` when it is a function.
   */
  width: (target?: 'line' | 'firstLine', value?: Value) => number;
};

/**
 * [UTIL] Make the functions that set content within its indents, prefixes, and suffix.
 *
 * @example `{ linePrefix: '│', indent: 2, contentPrefix: '> ' }`, then `line('parse')` => `│  > parse`
 */
export const genLineWrapper = <Value = unknown>({
  width,
  indent,
  rightIndent,
  linePrefix,
  lineSuffix,
  contentPrefix,
  firstContentPrefix,
  style,
}: LineWrapperOptions<Value> = {}): LineWrapper<Value> => {
  // The line prefix sits outermost, then the indent, then the content prefix.
  const basePrefix = (linePrefix ?? '') + (indent ? ' '.repeat(indent) : '');

  // The suffix is set only when there is a width: the right indent, then the line suffix outermost.
  const baseSuffix = width ? (rightIndent ? ' '.repeat(rightIndent) : '') + (lineSuffix ?? '') : '';

  const lineWidth = stripStyles(basePrefix + (contentPrefix ?? '') + baseSuffix).length;

  // Empty text is left as it is.
  const styleText = style ? (text: string) => (text ? style(text) : text) : (text: string) => text;

  const genLineFunc = (pre: string): LineWrapper<Value>['line'] => {
    if (basePrefix || baseSuffix) return text => basePrefix + styleText(pre + text) + baseSuffix;
    return pre ? text => styleText(pre + text) : styleText;
  };

  const line = genLineFunc(contentPrefix ?? '');

  // A first content prefix made by a function is made again from the value on each call.
  if (typeof firstContentPrefix === 'function') {
    return {
      line,
      firstLine: (text, value) => basePrefix + styleText(firstContentPrefix(value as Value) + text) + baseSuffix,
      width: (target = 'line', value) =>
        target === 'firstLine'
          ? stripStyles(basePrefix + firstContentPrefix(value as Value) + baseSuffix).length
          : lineWidth,
    };
  }

  const firstLineWidth =
    firstContentPrefix !== undefined ? stripStyles(basePrefix + firstContentPrefix + baseSuffix).length : lineWidth;

  return {
    line,
    firstLine: firstContentPrefix !== undefined ? genLineFunc(firstContentPrefix) : line,
    width: (target = 'line') => (target === 'firstLine' ? firstLineWidth : lineWidth),
  };
};
