import { parseArgs, ParseArgsOptionDescriptor } from 'node:util';
import type { StrValueObjectOptions, StrValueParsedOptions } from '../../stringValue/types/stringValueTypes';
import { getStringValue } from '../common/stringHandler';
import type { CmdOptionDef } from '../types/parseCommandTypes';

export const normalizeOptionDefs = (defs: Record<string, CmdOptionDef>): Record<string, ParseArgsOptionDescriptor> => {
  const returnDefs: Record<string, ParseArgsOptionDescriptor> = {};

  for (const name in defs) {
    const def = defs[name]!;

    if (def.type && !['string', 'boolean'].includes(def.type)) {
      returnDefs[name] = { ...def, type: 'string' };
    } else {
      returnDefs[name] = def;
    }
  }

  return returnDefs;
};

/**
 * Map the values `parseArgs` read to the declared options, keyed by each option's long name.
 */
export const toOptionValues = (
  optionValues: ReturnType<typeof parseArgs>['values'],
  optionDefs: Record<string, CmdOptionDef>
) => {
  const options: Record<string, StrValueParsedOptions> = {};
  const booleanValues: Record<string, boolean | boolean[]> = {};

  for (const [name, def] of Object.entries(optionDefs)) {
    // Keep a given flag's boolean from `parseArgs`, since it has no string to parse.
    if (def.type === 'boolean') {
      if (name in optionValues) {
        booleanValues[name] = optionValues[name] as boolean | boolean[];
      }
      continue;
    }

    options[name] = def;
  }

  // A flag's boolean is never read, since only the keys in `options` are parsed.
  const result = getStringValue().parseObject(
    optionValues as Record<string, string | undefined>,
    options as StrValueObjectOptions<typeof options>
  );

  return { ...result, values: { ...booleanValues, ...result.values } };
};
