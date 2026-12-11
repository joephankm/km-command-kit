import type { StrValueDefinition } from '../types/stringValueTypes';

/**
 * Parse text in an array form into trimmed items.
 */
export const parseArray = (
  text: string,
  { arrayForm = 'separator', arraySeparator = ',' }: StrValueDefinition = {}
): string[] | Error => {
  // Treat whitespace-only input as an empty list.
  if (!text.trim()) {
    return [];
  }

  if (arrayForm === 'separator') {
    return text.split(arraySeparator).map(item => item.trim());
  }

  try {
    const items: unknown = JSON.parse(text);

    // JSON has no `undefined`, so a non-object item is a string, number or boolean.
    if (Array.isArray(items) && items.every(item => typeof item !== 'object')) {
      return items.map(item => String(item).trim());
    }
  } catch {
    // Invalid JSON gets the same error as a JSON value that is not an array.
  }

  return new Error('The value must be a JSON array of strings, numbers or booleans');
};
