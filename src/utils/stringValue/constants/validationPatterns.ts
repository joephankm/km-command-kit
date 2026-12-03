import type { StrValuePatternPreset } from '../types/stringValueTypes';

/**
 * Regex for the built-in string validation patterns.
 */
export const STRING_PATTERNS: Record<StrValuePatternPreset, RegExp> = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?(?:[\s().-]*\d){7,15}[\s().-]*$/,
};
