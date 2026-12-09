import { markup } from '../../shellStyle';
import type { DefinitionItem, MakeDefinitionsOptions } from '../../shellStyle/types/markupTypes';
import type { DefinitionsOptions, DocLogSettings, DocLogStyle } from '../types/docLogTypes';
import type { DocLogFuncs } from './docLog';

/**
 * The layout of a definition list, with the options of each layout, as a call gives them.
 */
type LayoutOptions = Pick<
  DefinitionsOptions,
  'layout' | 'alignedOptions' | 'stackedOptions' | 'inlineOptions' | 'palette'
>;

/**
 * The layout of a definition list, with the options of that layout, as `makeDefinitions` takes
 * them.
 */
type MarkupLayoutOptions = Pick<
  MakeDefinitionsOptions,
  'layout' | 'alignedOptions' | 'stackedOptions' | 'inlineOptions'
>;

/**
 * Create the definitions-printing method for a document log.
 */
export default (
  { width, definitionLayouts }: DocLogSettings,
  { getStyleFunc, defaultAlign, startLines, endPrintLines }: DocLogFuncs
) => {
  // Each layout's configured options, its label style created once as a style function.
  const layouts = {
    stacked: definitionLayouts.stacked?.labelStyle
      ? { ...definitionLayouts.stacked, labelStyle: getStyleFunc(definitionLayouts.stacked.labelStyle) }
      : definitionLayouts.stacked,
    aligned: definitionLayouts.aligned?.labelStyle
      ? { ...definitionLayouts.aligned, labelStyle: getStyleFunc(definitionLayouts.aligned.labelStyle) }
      : definitionLayouts.aligned,
    inline: definitionLayouts.inline?.labelStyle
      ? { ...definitionLayouts.inline, labelStyle: getStyleFunc(definitionLayouts.inline.labelStyle) }
      : definitionLayouts.inline,
  };

  /**
   * Get the layout to print in, the default one when none is given, with only that layout's
   * options: those given laid over the configured ones, option by option.
   */
  const layoutOptions = (options: LayoutOptions): MarkupLayoutOptions => {
    const layout = options.layout ?? definitionLayouts.default ?? 'stacked';
    const mergedOptions: Record<string, unknown> = { ...layouts[layout] };

    const layoutOptions: Record<string, unknown> | undefined = options[`${layout}Options`];
    if (layoutOptions) {
      for (const key in layoutOptions) {
        // An option the call leaves undefined keeps the configured one.
        if (layoutOptions[key] === undefined) continue;

        mergedOptions[key] =
          key === 'labelStyle'
            ? getStyleFunc(layoutOptions[key] as DocLogStyle, options.palette, 'labelStyle')
            : layoutOptions[key];
      }
    }

    // A palette's label style takes priority over the layout's own.
    if (options.palette && !mergedOptions.labelStyle)
      mergedOptions.labelStyle = getStyleFunc(undefined, options.palette, 'labelStyle');

    return { layout, [`${layout}Options`]: mergedOptions };
  };

  /**
   * Print a definition list, every label shown with its content.
   */
  return (
    items: DefinitionItem[],
    {
      layout,
      marker,
      indent,
      align,
      alignedOptions,
      stackedOptions,
      inlineOptions,
      style,
      palette,
      spaceBefore,
      spaceAfter,
    }: DefinitionsOptions = {}
  ) => {
    const lines = startLines(spaceBefore);

    const block = markup.makeDefinitions(items, {
      width,
      indent,
      align: defaultAlign(align),
      marker,
      style: getStyleFunc(style, palette),
      ...layoutOptions({ layout, alignedOptions, stackedOptions, inlineOptions, palette }),
    });
    lines.push(block);

    endPrintLines(lines, spaceAfter);
  };
};
