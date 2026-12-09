import { NUMBER_STYLES } from '../../shellStyle/common/numberStyles';
import { markup } from '../../shellStyle';
import { makeToParams } from '../common/paramUtils';
import type { MakeListOptions } from '../../shellStyle/types/markupTypes';
import config from '../configs/docLogConfig';
import type { DocLogSettings, ListItem, ListItemParams, ListOptions, TopListItem } from '../types/docLogTypes';
import type { DocLogFuncs } from './docLog';

/**
 * Normalize a list item for processing.
 */
const toItemParams = makeToParams<ListItemParams, 'text'>('text');

/**
 * Create the list-printing method for a document log.
 */
export default (
  { width, bulletListType, numberedListType, listIndents }: DocLogSettings,
  { getStyleFunc, defaultAlign, startLines, endPrintLines }: DocLogFuncs
) => {
  // Marker styles by level; reuse the configured sequence for deeper levels.
  const bullets = config.bulletListStyles[bulletListType];
  const numberMarkers = config.numberedListStyles[numberedListType];

  /**
   * Add the formatted items at a given list level.
   */
  const traverseItemsAndPush = (
    lines: string[],
    items: ListItem[],
    level: number,
    levelOptions: Pick<MakeListOptions, 'numbered' | 'align' | 'style'>,
    baseIndent: number
  ) => {
    // Reuse the final configured indent for deeper levels; default all levels to zero.
    const indent = baseIndent + (listIndents?.length ? listIndents[Math.min(level, listIndents.length) - 1]! : 0);
    let textBag: string[] = [];

    // Keep numbering continuous within this level and align numbers to a shared width.
    let numberCount = 0;

    // Group sibling items together, ending a group before printing nested items.
    const finishLevel = () => {
      if (!textBag.length) return;

      if (levelOptions.numbered) {
        const [numberType, numberMarker] = numberMarkers[(level - 1) % numberMarkers.length]!;
        let numberWidth = 0;
        let textCount = 0;

        for (const item of items) {
          if (toItemParams(item).text !== undefined) textCount++;
        }

        for (let number = 1; number <= textCount; number++) {
          numberWidth = Math.max(numberWidth, NUMBER_STYLES[numberType](number).length);
        }

        lines.push(
          ...markup.makeList(textBag, {
            width,
            indent,
            ...levelOptions,
            startNumber: numberCount + 1,
            numberType,
            numberWidth,
            marker: numberMarker,
            asArray: true,
          })
        );

        numberCount += textBag.length;
      } else {
        lines.push(
          ...markup.makeList(textBag, {
            width,
            indent,
            ...levelOptions,
            marker: bullets[(level - 1) % bullets.length],
            asArray: true,
          })
        );
      }

      textBag = [];
    };

    for (const item of items) {
      const { text, items: nestedItems } = toItemParams(item);

      // Print text when present; items without text can still contain nested items.
      if (text !== undefined) textBag.push(text);

      if (nestedItems?.length) {
        finishLevel();
        traverseItemsAndPush(lines, nestedItems, level + 1, levelOptions, baseIndent);
      }
    }

    finishLevel();
  };

  /**
   * Print a formatted list.
   */
  return (
    items: TopListItem[],
    { numbered = false, indent = 0, align, style, palette, spaceBefore, spaceAfter }: ListOptions = {}
  ) => {
    const lines = startLines(spaceBefore);
    const levelOptions = {
      numbered,
      align: defaultAlign(align),
      style: style || palette ? getStyleFunc(style, palette) : undefined,
    };

    const hasLevel = items.some(item => typeof item === 'object' && item.level !== undefined);

    if (hasLevel) {
      // Group adjacent top-level items and start a new group when their levels change.
      let itemsBag: ListItem[] = [];
      let currLevel = 1;

      for (const item of items) {
        const level = (typeof item === 'object' ? item.level : undefined) ?? 1;

        if (level !== currLevel) {
          if (itemsBag.length) {
            traverseItemsAndPush(lines, itemsBag, currLevel, levelOptions, indent);
            itemsBag = [];
          }

          currLevel = level;
        }

        itemsBag.push(item);
      }

      traverseItemsAndPush(lines, itemsBag, currLevel, levelOptions, indent);
    } else {
      traverseItemsAndPush(lines, items, 1, levelOptions, indent);
    }

    endPrintLines(lines, spaceAfter);
  };
};
