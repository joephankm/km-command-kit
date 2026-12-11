import { parseArgs } from 'node:util';
import { lazyCreate } from '../common/creatorUtils';
import envMeta from '../envMeta/envMeta';
import manualLog from '../manualLog/manualLog';
import type { CmdManualError } from '../types/manualLogTypes';
import type { CmdOptionDef, CmdParams, CmdParseResult, GroupedOrFlat } from '../types/parseCommandTypes';
import { toArgValues } from './argumentHelpers';
import { normalizeOptionDefs, toOptionValues } from './optionHelpers';

/**
 * Merge options given in groups into one flat set, keyed by their long name.
 */
const flattenDefs = (options: GroupedOrFlat<CmdOptionDef>): Record<string, CmdOptionDef> => {
  if (Array.isArray(options)) {
    const returnedOptions: Record<string, CmdOptionDef> = {};

    for (const { items } of options as { items: Record<string, CmdOptionDef> }[]) {
      for (const name in items) {
        returnedOptions[name] = items[name]!;
      }
    }

    return returnedOptions;
  }

  return options as Record<string, CmdOptionDef>;
};

/**
 * Parse the command's input from `process.argv` into its options and arguments.
 */
export default <const T extends CmdParams>({ options, args, argsStart = 2, manual }: T): CmdParseResult<T> => {
  type Return = CmdParseResult<T>;
  const inputArgs = process.argv.slice(argsStart);

  const logger = lazyCreate(() =>
    manualLog({ ...manual, command: manual?.command ?? envMeta.command(), options, arguments: args })
  );

  if (inputArgs.includes('--help')) {
    logger().manual();
    process.exit(0);
  }

  const optionDefs = options ? flattenDefs(options) : undefined;

  const { values, positionals } = parseArgs({
    args: inputArgs,
    options: optionDefs ? normalizeOptionDefs(optionDefs) : undefined,
    allowPositionals: true,
  });

  // The errors of each option and argument that failed, kept apart by kind.
  const manualError: CmdManualError = {};
  const result = {
    positionals,
  } as Partial<Return>;

  if (optionDefs) {
    const parsedOptions = toOptionValues(values, optionDefs);

    if (!parsedOptions.success) {
      manualError.options = parsedOptions.errors as Record<string, Error>;
    } else {
      result.options = parsedOptions.values as Return['options'];
    }
  }

  if (args) {
    const parsedArgs = toArgValues(positionals, args);

    if (parsedArgs && !parsedArgs.success) {
      manualError.arguments = parsedArgs.errors as Record<string, Error>;
    } else {
      // @ts-expect-error -- cannot handle dynamic type
      result.args = parsedArgs.values as Return['args'];
    }
  }

  // Any option or argument that failed stops the command, after the error is printed.
  if (Object.keys(manualError).length) {
    logger().error(manualError);

    process.exit(1);
  }

  return result as Return;
};
