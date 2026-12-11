import { textStyleFunc } from '../../shellStyle/styleText/styleFuncByCode';
import { lazyCreate } from '../common/creatorUtils';
import config from '../configs/manualLogConfig';
import type { CmdManualDefinition, CmdManualError, CmdManualSectionName } from '../types/manualLogTypes';
import { getErrorMessage } from './errorHelpers';
import sectionLog from './sectionLog';

/**
 * The sections the help manual shows, in order, when the config has no `help` template.
 */
const DEFAULT_HELP_TEMPLATE: CmdManualSectionName[] = ['description', 'usages', 'options'];

/**
 * The sections the error manual shows, in order, when the config has no `error` template.
 */
const DEFAULT_ERROR_TEMPLATE: CmdManualSectionName[] = ['error', 'usages', 'examples'];

/**
 * Create a manual log, with a method to print each section of a command's manual, and one to print
 * the whole help manual.
 */
export default (definition: CmdManualDefinition) => {
  const errorLog = lazyCreate(() => {
    const styleFunc = textStyleFunc(config.settings.errorStyle ?? 'error');
    return (message: string) => console.error(styleFunc(message));
  });

  const sectionLogs = sectionLog(definition);

  return {
    ...sectionLogs,

    /**
     * Print the help manual.
     */
    manual: () => {
      // Each section of the `help` template is printed in order.
      for (const name of config.template.help ?? DEFAULT_HELP_TEMPLATE) {
        // A section with no section log yet is left out.
        if (!(name in sectionLogs)) continue;

        sectionLogs[name as keyof typeof sectionLogs]();
      }
    },

    /**
     * Print the error.
     */
    error: (messageOrObject: string | CmdManualError) => {
      const template = config.template.error ?? DEFAULT_ERROR_TEMPLATE;

      // Auto add `options` or `arguments` to the template when either has an error.
      if (typeof messageOrObject === 'object') {
        if ('options' in messageOrObject && !template.includes('options')) template.push('options');
        if ('arguments' in messageOrObject && !template.includes('arguments')) template.push('arguments');
      }

      // Each section of the `error` template is printed in order.
      for (const name of config.template.error ?? DEFAULT_ERROR_TEMPLATE) {
        switch (name) {
          case 'error': {
            const message = getErrorMessage(messageOrObject);
            if (message) errorLog()(message);

            break;
          }

          case 'options':
          case 'arguments': {
            // With options or arguments that failed, their section shows only them.
            const failedNames = typeof messageOrObject === 'string' ? [] : Object.keys(messageOrObject[name] ?? {});
            sectionLogs[name]({ isError: true, include: failedNames.length ? failedNames : undefined });

            break;
          }

          default:
            // A section with no section log yet is left out.
            if (name in sectionLogs) {
              sectionLogs[name as keyof typeof sectionLogs]({ isError: true });
            }
        }
      }
    },
  };
};
