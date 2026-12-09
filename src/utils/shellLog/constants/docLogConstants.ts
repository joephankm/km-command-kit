import type { NumberStyleName } from '../../shellStyle/common/numberStyles';

/**
 * The bulleted list marker for each of the 10 list levels, from the first.
 */
export const BULLET_LIST_MARKERS = ['•', '◦', '▪', '▫', '•', '◦', '▪', '▫', '•', '◦'] as const;

/**
 * The marker after each number of a numbered list, for each of the 10 list levels, from the first.
 */
export const NUMBERED_LIST_MARKERS = ['.', '.', '.', '.', '.', ')', ')', ')', ')', ')'] as const;

/**
 * The number type of a numbered list, for each of the 10 list levels, from the first.
 */
export const NUMBERED_LIST_NUMBER_TYPES = [
  'decimal',
  'lowerAlpha',
  'lowerRoman',
  'upperAlpha',
  'upperRoman',
  'decimal',
  'lowerAlpha',
  'lowerRoman',
  'upperAlpha',
  'upperRoman',
] as const satisfies readonly NumberStyleName[];

/**
 * How many levels each document log setting is merged over the configured one. A setting not
 * listed is replaced whole.
 */
export const SETTINGS_MERGE_LEVELS = { styles: 1, titles: 1, definitionLayouts: 2, palettes: 2 } as const;
