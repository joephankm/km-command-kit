/**
 * Levels counted down by one, for a type that goes a set number of levels deep.
 */
type PrevLevel = [never, 0, 1, 2, 3, 4];

/**
 * A type with every property optional, for the given number of levels down, or every level with
 * `true`.
 */
export type PartialLevels<T, Level extends number | true> = Level extends 0
  ? T
  : T extends object
    ? { [Key in keyof T]?: PartialLevels<T[Key], Level extends number ? PrevLevel[Level] : true> }
    : T;

/**
 * How many levels each setting is merged over its base value, or `true` for every level.
 */
export type MergeLevels<T> = Partial<Record<keyof T, number | true>>;

/**
 * Settings given over a base, each one optional, and partial for as many levels as it is merged.
 */
export type SettingsInput<T, Levels extends MergeLevels<T>> = {
  [Key in keyof T]?: PartialLevels<T[Key], Levels[Key] extends number | true ? Levels[Key] : 0>;
};

/**
 * Merge the given settings over the base ones, each for as many levels as `levels` gives it.
 */
export const mergeSettings = <T extends object, const Levels extends MergeLevels<T>>(
  base: T,
  input: SettingsInput<T, Levels>,
  levels?: Levels,
  level?: number
): T => {
  const merged = { ...base } as Record<string, unknown>;

  for (const key in input) {
    const value: unknown = input[key];

    // An undefined value keeps the base one.
    if (value === undefined) continue;

    const baseValue = merged[key];
    // A nested object takes the level left from its parent, rather than a level of its own.
    const givenLevel: number | true = level ?? levels?.[key] ?? 0;
    // `true` never runs out of levels.
    const keyLevel = givenLevel === true ? Infinity : givenLevel;

    // A value with no level left, or an empty value on either side, replaces the base one.
    if (keyLevel === 0 || !value || !baseValue) {
      merged[key] = value;
    } else if (typeof value === 'object' && typeof baseValue === 'object') {
      merged[key] = mergeSettings(baseValue, value, undefined, keyLevel - 1);
    } else {
      merged[key] = value;
    }
  }

  return merged as T;
};
