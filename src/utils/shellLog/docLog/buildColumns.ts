import { markup } from '../../shellStyle';
import type { ValueOrIndexed } from '../../shellStyle/types/commonTypes';
import type { ColumnContent } from '../../shellStyle/types/markupTypes';
import type { ShellStyleFunc } from '../../shellStyle/types/styleTypes';
import type { ColumnsOptions, DocLogSettings, DocLogStyle, PaletteName } from '../types/docLogTypes';
import type { DocLogFuncs } from './docLog';

/**
 * Create the columns-printing method for a document log.
 */
export default ({ width, columnGap }: DocLogSettings, { getStyleFunc, startLines, endPrintLines }: DocLogFuncs) => {
  /**
   * Resolve the style function of every column, or of each column by its position, filling the
   * columns without a style of their own with the default style.
   */
  const columnStyle = (
    contents: ColumnContent[] | ColumnContent[][],
    style: ValueOrIndexed<DocLogStyle | undefined>,
    palette?: PaletteName
  ): ValueOrIndexed<ShellStyleFunc> | undefined => {
    // A palette's style, or the default style when none is given, applies to every column alike.
    if (palette || !style) return getStyleFunc(undefined, palette);

    if (typeof style === 'string' || Array.isArray(style)) return getStyleFunc(style as DocLogStyle);

    const defaultStyle = getStyleFunc();

    const columnCount = Array.isArray(contents[0])
      ? Math.max(0, ...(contents as ColumnContent[][]).map(row => row.length))
      : contents.length;
    const styleFuncMap: Record<number, ShellStyleFunc> = {};

    for (let index = 0; index < columnCount; index++) {
      if (style[index]) {
        styleFuncMap[index] = getStyleFunc(style[index])!;
      } else if (defaultStyle) {
        styleFuncMap[index] = defaultStyle;
      }
    }

    return styleFuncMap;
  };

  /**
   * Print rows of content in columns.
   */
  return (
    contents: ColumnContent[] | ColumnContent[][],
    { width: columnWidth, indent, align, gap, ellipsis, style, palette, spaceBefore, spaceAfter }: ColumnsOptions = {}
  ) => {
    const lines = startLines(spaceBefore);

    // Share the document width among the columns unless the call sets its own widths.
    const columnsBlock = markup.makeColumns(contents, {
      width: columnWidth ?? width,
      indent,
      align,
      gap: gap ?? columnGap,
      ellipsis,
      style: columnStyle(contents, style, palette),
    });
    lines.push(columnsBlock);

    endPrintLines(lines, spaceAfter);
  };
};
