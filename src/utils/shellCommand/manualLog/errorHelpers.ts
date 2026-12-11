import config from '../configs/manualLogConfig';
import type { CmdManualError, CmdManualErrorKind, CmdManualErrorMessageKey } from '../types/manualLogTypes';

/**
 * The kinds of input that can fail, in the order their names are joined in an error message key.
 */
const ERROR_KINDS: CmdManualErrorKind[] = ['options', 'arguments'];

/**
 * Get the message of an error, given as the message itself or as an error object.
 */
export const getErrorMessage = (messageOrObject: string | CmdManualError): string | undefined => {
  // When a message is passed that message is used to print error.
  if (typeof messageOrObject === 'string') return messageOrObject;
  if (messageOrObject.message) return messageOrObject.message;

  const failedKinds = ERROR_KINDS.filter(kind => Object.keys(messageOrObject[kind] ?? {}).length);

  // Each failed option and argument, named the way the manual names it.
  const details = failedKinds.flatMap(kind =>
    Object.entries(messageOrObject[kind] ?? {}).map(
      ([name, error]) => `'${kind === 'options' ? `--${name}` : `<${name}>`}': ${error.message}`
    )
  );

  // A single error is shown on its own, with no guessed message.
  if (details.length === 1) return details[0];

  // The kinds of input that failed, joined with `_`, are the key of the guessed message.
  const message = config.errorMessages[failedKinds.join('_') as CmdManualErrorMessageKey];

  // Each error follows the guessed message on its own line, indented under it.
  return [message, ...details.map(detail => `  ${detail}`)].filter(Boolean).join('\n') || undefined;
};
