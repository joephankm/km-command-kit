import { NUMBER_STYLES } from '../../shellStyle/common/numberStyles';
import { markup } from '../../shellStyle';
import { makeToParams } from '../common/paramUtils';
import type {
  DividerOptions,
  DocLogSettings,
  TitleOptions,
  TitleVariantName,
  TitleVariantOrOptions,
} from '../types/docLogTypes';
import type { DocLogFuncs } from './docLog';

/**
 * Normalize the input used to choose title options.
 */
const titleOptions = makeToParams<TitleOptions, 'variant'>('variant');

/**
 * Create the title-printing method for a document log.
 */
export default (
  { width, titles }: DocLogSettings,
  { getStyleFunc, defaultAlign, startLines, endPrintLines }: DocLogFuncs,
  divider: (options?: DividerOptions) => void
) => {
  // Track numbering independently for each title variant.
  const titleCounts: Partial<Record<TitleVariantName, number>> = {};

  /**
   * Print a formatted title.
   */
  return (text: string, variantOrOptions: TitleVariantOrOptions) => {
    const { numbered, dividerBefore, underline, spaceBefore, indent, align, variant, palette } =
      titleOptions(variantOrOptions);
    const { style: titleStyle, numberMarker, underline: variantUnderline, lineFill } = titles?.[variant] ?? {};
    // A palette's title style takes priority over the variant's own; a title takes no default style.
    const titleStyleFunc = titleStyle || palette ? getStyleFunc(titleStyle, palette, 'titleStyle') : undefined;

    // Print a requested divider as a separate block before the title, in the title's palette.
    if (dividerBefore) divider({ palette });

    const lines = startLines(spaceBefore);

    if (numbered && numberMarker) {
      const [numberType, marker] = numberMarker;
      const count = (titleCounts[variant] ?? 0) + 1;

      titleCounts[variant] = count;
      text = NUMBER_STYLES[numberType](count) + marker + ' ' + text;
    }

    const block = markup.makeBlock(text, { width, indent, align: defaultAlign(align) });

    lines.push(markup.formatText(block, { style: titleStyleFunc }));

    // Keep a requested underline directly beneath the title text.
    if ((underline ?? variantUnderline) && width) {
      // TODO: draw with `drawBox`'s `line` once Split Draw Box makes it return the line.
      lines.push(
        markup.formatText(markup.displayLine('', { width, fill: lineFill ?? '─' }), { style: titleStyleFunc })
      );
    }

    endPrintLines(lines);
  };
};
