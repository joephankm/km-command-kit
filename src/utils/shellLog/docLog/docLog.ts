import { markup } from '../../shellStyle';
import { createStyleFuncMap, textStyleFunc } from '../../shellStyle/styleText/styleFuncByCode';
import type { ShellTextStyle, TextAlign } from '../../shellStyle/types/markupTypes';
import type { ShellStyleFunc } from '../../shellStyle/types/styleTypes';
import { mergeSettings } from '../common/settingUtils';
import config from '../configs/docLogConfig';
import { SETTINGS_MERGE_LEVELS } from '../constants/docLogConstants';
import buildBody from './buildBody';
import buildColumns from './buildColumns';
import buildDefinitions from './buildDefinitions';
import buildDivider from './buildDivider';
import buildLine from './buildLine';
import buildList from './buildList';
import buildTitle from './buildTitle';
import type { DocLogSettings, DocLogStyle, Palette, PaletteName } from '../types/docLogTypes';

/**
 * Shared helpers used to create document log methods.
 */
export type DocLogFuncs = {
  /**
   * Style function for a named or custom style, or for a palette's style when a palette is given.
   */
  getStyleFunc: (
    style?: DocLogStyle,
    palette?: PaletteName,
    paletteStyle?: keyof Palette
  ) => ShellStyleFunc | undefined;

  /**
   * Alignment resolved from block options and document settings.
   */
  defaultAlign: (align: TextAlign | undefined) => TextAlign | undefined;

  /**
   * Leading lines prepared for a block.
   */
  startLines: (spaceBefore: number | undefined) => string[];

  /**
   * Trailing spacing and printed output for a block.
   */
  endPrintLines: (lines: string[], spaceAfter?: number) => void;
};

/**
 * Create a document log with shared settings for its output methods.
 */
const docLog = (logSettings: Partial<DocLogSettings> = {}) => {
  // Apply instance options over the configured settings.
  const settings = mergeSettings(config.settings, logSettings, SETTINGS_MERGE_LEVELS);

  const { justifyContent, spacing = 0 } = settings;

  // Cache the formatter function of every named style.
  const styleFuncMap = createStyleFuncMap({ ...settings.styles } as Record<string, ShellTextStyle>);
  console.log('styleFuncMap', styleFuncMap);

  /**
   * Get the style function of a style, or of a palette's style when a palette is given.
   */
  const getStyleFunc = (
    style: DocLogStyle | undefined,
    palette?: PaletteName,
    paletteStyle?: keyof Palette
  ): ShellStyleFunc | undefined => {
    // A palette's style takes priority over the style given.
    if (palette) {
      style = settings.palettes[palette][paletteStyle ?? 'style'] ?? settings.palettes[palette].style;
    } else if (!style) {
      return styleFuncMap['default'];
    }

    if (typeof style === 'string' && style in styleFuncMap) return styleFuncMap[style];

    return textStyleFunc(style as ShellTextStyle);
  };

  /**
   * Resolve the alignment for a document block.
   */
  const defaultAlign: DocLogFuncs['defaultAlign'] = justifyContent ? align => align ?? 'justify' : align => align;

  // Track trailing spacing so it can be printed before the next block.
  let spaceAfterLast = false;

  /**
   * Prepare leading spacing for a block.
   *
   * Use block-specific spacing when provided; otherwise use the document's configured spacing.
   */
  const startLines: DocLogFuncs['startLines'] = spaceBefore => {
    if (spaceAfterLast) {
      spaceAfterLast = false;
      return [];
    }

    const count = spaceBefore ?? spacing;
    return count ? [markup.makeBlank(count - 1)] : [];
  };

  /**
   * Print a document block with its requested trailing spacing.
   */
  const endPrintLines: DocLogFuncs['endPrintLines'] = (lines, spaceAfter) => {
    if (spaceAfter) {
      spaceAfterLast = true;
      lines.push(markup.makeBlank(spaceAfter - 1));
    }

    console.log(lines.join('\n'));
  };

  // Helpers shared with each method builder.
  const docFunctions: DocLogFuncs = { getStyleFunc, defaultAlign, startLines, endPrintLines };

  const divider = buildDivider(settings, docFunctions);

  return {
    /**
     * Print a formatted title.
     */
    title: buildTitle(settings, docFunctions, divider),

    /**
     * Print formatted body text.
     */
    body: buildBody(settings, docFunctions),

    /**
     * Print a single line of text, apart from the document's spacing.
     */
    line: buildLine(settings, docFunctions),

    /**
     * Print a divider across the document width.
     */
    divider,

    /**
     * Print a formatted list.
     */
    list: buildList(settings, docFunctions),

    /**
     * Print a definition list, every label shown with its content.
     */
    definitions: buildDefinitions(settings, docFunctions),

    /**
     * Print rows of content in columns.
     */
    columns: buildColumns(settings, docFunctions),
  };
};

export default docLog;
