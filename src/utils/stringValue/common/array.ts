/**
 * Split delimited text into trimmed items.
 */
export const splitArray = (text: string, separator = ','): string[] => {
  // Treat whitespace-only input as an empty list.
  if (!text.trim()) {
    return [];
  }

  return text.split(separator).map(item => item.trim());
};
