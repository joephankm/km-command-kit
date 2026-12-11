import type { StrValueObjectOptions, StrValueParsedOptions } from '../../stringValue/types/stringValueTypes';
import { getStringValue } from '../common/stringHandler';
import type { CmdArgumentDef } from '../types/parseCommandTypes';

/**
 * The slot an argument reads from: one index, or a `[from, to]` range with `to` excluded.
 */
type ArgPosition = number | [number, number];

/**
 * Resolve a slot against the number of positionals.
 */
const calcPosition = (pos: number, length: number): number =>
  // A negative slot counts back from the end.
  pos < 0 ? length + pos : pos;

/**
 * Map each argument's name to the position or range of positions it reads from.
 */
const mapPositions = (argumentDefs: Record<string, CmdArgumentDef>, positionLength: number) => {
  const positionMap: Record<string, ArgPosition> = {};

  const mappedPositions = new Set<number>();
  const unprocessedNames: string[] = [];

  // [STEP] 1: Map positions which are defined
  for (const name in argumentDefs) {
    const argDef = argumentDefs[name]!;

    // [CASE]: Arguments are a range from positions
    if (argDef.fromPosition !== undefined || argDef.toPosition !== undefined) {
      if (argDef.default !== undefined && !Array.isArray(argDef.default)) {
        throw new TypeError(`Argument "${name}" takes a range of positions, so its \`default\` must be an array.`);
      }
      if (argDef.position !== undefined) {
        throw new TypeError(`Argument "${name}" takes a range of positions, so it cannot also set \`position\`.`);
      }

      const from = calcPosition(argDef.fromPosition ?? 0, positionLength);
      const to = argDef.toPosition === undefined ? positionLength : calcPosition(argDef.toPosition, positionLength);
      positionMap[name] = [from, to];
      for (let index = from; index < to; index++) {
        mappedPositions.add(index);
      }
    }
    // [CASE]: The argument is specified a position
    else if (argDef.position !== undefined) {
      positionMap[name] = argDef.position;
      mappedPositions.add(argDef.position);
    }
    // [CASE]: Auto arrange the position by the input order
    else {
      unprocessedNames.push(name);
    }
  }

  // [STEP] 2: Auto arrange the positions which are not mapped
  let nextPos = 0;
  for (const name of unprocessedNames) {
    while (mappedPositions.has(nextPos)) {
      nextPos++;
    }
    positionMap[name] = nextPos;
    mappedPositions.add(nextPos);
  }

  return positionMap;
};

/**
 * Map positionals to the declared arguments, keyed by each argument's name.
 */
export const toArgValues = (positionals: string[], argumentDefs: Record<string, CmdArgumentDef>) => {
  const positionMap = mapPositions(argumentDefs, positionals.length);

  const values: Record<string, string | string[] | undefined> = {};
  const options: Record<string, StrValueParsedOptions> = {};

  for (const name in argumentDefs) {
    const argDef = argumentDefs[name]!;
    const argPos = positionMap[name]!;

    // A range reads its positionals as the items of a multiple value.
    if (Array.isArray(argPos)) {
      values[name] = positionals.slice(argPos[0], argPos[1]);
      options[name] = { ...argDef, multiple: true };
    } else {
      values[name] = positionals[argPos];
      options[name] = argDef;
    }
  }

  return getStringValue().parseObject(
    values as Record<string, string | undefined>,
    options as StrValueObjectOptions<typeof options>
  );
};
