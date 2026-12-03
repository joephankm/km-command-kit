import makeStringValue from '@/utils/stringValue/makeStringValue';

// Checks every example and claim in `src/utils/stringValue/stringValue.docs.md`.

enum Env {
  Dev = 'dev',
  Prod = 'prod',
}

const { parseValue, validateValue, parseObject } = makeStringValue();

// Type checks from the docs: `pnpm lint` fails if any line below does not type-check.

const { success, values, errors } = parseObject(process.env, {
  PORT: { type: 'number', toNumber: true, required: true },
  NODE_ENV: { enumOf: Env, default: Env.Dev },
  DEBUG: { type: 'boolean', toBoolean: true },
});

if (success) {
  const port: number = values.PORT;
  const nodeEnv: Env = values.NODE_ENV;
  const debug: boolean | undefined = values.DEBUG;
  console.log('quick start types ok', { port, nodeEnv, debug });
} else {
  console.log('quick start errors (expected, no PORT in env):', Object.keys(errors));
}

const { valid, error } = validateValue('70000', { type: 'number', max: 65535 });

if (!valid) {
  console.log('destructured validateValue narrows:', error.message);
}

// @ts-expect-error - `default` is checked against the parsed type
const wrongDefault = () => parseValue(undefined, { type: 'number', toNumber: true, default: '8080' });

enum Level {
  Low = 1,
}
// @ts-expect-error - `enumOf` takes string enums only
const numericEnum = () => parseValue('1', { enumOf: Level });

const resultTypes: [unknown, unknown, unknown, unknown, unknown, unknown, unknown] = [
  parseValue('x', {}) satisfies string | Error | undefined,
  parseValue('x', { required: true }) satisfies string | Error,
  parseValue('x', { default: 'x' }) satisfies string | Error,
  parseValue('dev', { enumOf: Env }) satisfies Env | Error | undefined,
  parseValue('1', { type: 'number', toNumber: true }) satisfies number | Error | undefined,
  parseValue('1', { type: 'boolean', toBoolean: true }) satisfies boolean | Error | undefined,
  parseValue('a', { multiple: true, required: true }) satisfies string[] | Error,
];

// Runtime checks.

/**
 * Show a result as text, with an `Error` shown by its message.
 */
const show = (result: unknown): string => {
  if (result instanceof Error) {
    return `Error(${JSON.stringify(result.message)})`;
  }

  return result === undefined ? 'undefined' : JSON.stringify(result);
};

const globalPattern = /^[a-z]+$/g;

const cases: [label: string, actual: unknown, expected: string][] = [
  ['quick start, toNumber', parseValue(' 8080 ', { type: 'number', toNumber: true }), '8080'],
  ['quick start, not a number', parseValue('abc', { type: 'number' }), 'Error("The value must be a number")'],
  ['quick start, multiple', parseValue('a, b', { multiple: true }), '["a","b"]'],
  ['quick start, validateValue', validateValue('maybe', { type: 'boolean' }).valid, 'false'],
  ['validate, missing optional is valid', validateValue(undefined, {}).valid, 'true'],
  [
    'parseObject, extra keys left out',
    Object.keys(parseObject({ A: '1', B: '2' } as Record<string, string>, { A: {} }).values).join(),
    '"A"',
  ],
  [
    'parseObject, failed values keep the passed',
    JSON.stringify(parseObject({ A: 'x' }, { A: { type: 'number' }, B: { default: 'b' } }).values),
    '"{\\"B\\":\\"b\\"}"',
  ],
  ['string is trimmed', parseValue(' hi ', {}), '"hi"'],
  ['only spaces is missing', parseValue('   ', {}), 'undefined'],
  ['missing, default', parseValue(undefined, { default: 'x' }), '"x"'],
  [
    'required wins over default',
    parseValue(undefined, { required: true, default: 'x' }),
    'Error("The value is required")',
  ],
  ['default is not checked', parseValue(undefined, { oneOf: ['a'], default: 'z' }), '"z"'],
  ['empty item kept', parseValue('a,,b', { multiple: true }), '["a","","b"]'],
  [
    'empty item fails a number',
    parseValue('1,,2', { type: 'number', multiple: true }),
    'Error("1 of the items is not valid:\\nThe value must be a number")',
  ],
  [
    'counts checked before items',
    parseValue('x,y,z', { type: 'number', multiple: true, maxCount: 2 }),
    'Error("The value must have at most 2 items")',
  ],
  [
    'minCount message',
    parseValue('a', { multiple: true, minCount: 2 }),
    'Error("The value must have at least 2 items")',
  ],
  ['counts ignored without multiple', parseValue('a', { minCount: 2 }), '"a"'],
  [
    'merged item errors',
    parseValue('x, y', { type: 'number', multiple: true }),
    'Error("2 of the items are not valid:\\nThe value must be a number\\nThe value must be a number")',
  ],
  ['enumOf over oneOf', parseValue('a', { enumOf: Env, oneOf: ['a'] }), 'Error("The value must be one of dev, prod")'],
  ['email preset', parseValue('joe@', { pattern: 'email' }), 'Error("The value must be a valid email")'],
  ['phone preset', parseValue('+84 (28) 3822-1234', { pattern: 'phone' }), '"+84 (28) 3822-1234"'],
  ['RegExp message', parseValue('ABC', { pattern: /^[a-z]+$/ }), 'Error("The value must match the pattern ^[a-z]+$")'],
  ['global RegExp, 1st', parseValue('abc', { pattern: globalPattern }), '"abc"'],
  ['global RegExp, 2nd', parseValue('abc', { pattern: globalPattern }), '"abc"'],
  ['isInteger', parseValue('1.5', { type: 'number', isInteger: true }), 'Error("The value must be an integer")'],
  ['less', parseValue('10', { type: 'number', less: 10 }), 'Error("The value must be less than 10")'],
  ['greater', parseValue('0', { type: 'number', greater: 0 }), 'Error("The value must be greater than 0")'],
  ['min', parseValue('-1', { type: 'number', min: 0 }), 'Error("The value must be at least 0")'],
  ['max', parseValue('11', { type: 'number', max: 10 }), 'Error("The value must be at most 10")'],
  ['less over max', parseValue('9', { type: 'number', less: 10, max: 5 }), '"9"'],
  ['number stays a string', parseValue('42', { type: 'number' }), '"42"'],
  ['hex passes', parseValue('0x1F', { type: 'number', toNumber: true }), '31'],
  ['exponent passes', parseValue('1e3', { type: 'number', toNumber: true }), '1000'],
  ['Infinity fails', parseValue('Infinity', { type: 'number' }), 'Error("The value must be a number")'],
  ['boolean message', parseValue('maybe', { type: 'boolean' }), 'Error("The value must be one of true, false, 1, 0")'],
  ['boolean case ignored', parseValue('Y', { type: 'boolean', toBoolean: true, allowed: ['yN'] }), 'true'],
  ['boolean kept as typed', parseValue('TRUE', { type: 'boolean' }), '"TRUE"'],
  ['boolean tF false', parseValue('f', { type: 'boolean', toBoolean: true, allowed: ['tF'] }), 'false'],
];

let failed = 0;

for (const [label, actual, expected] of cases) {
  const shown = show(actual);
  const ok = shown === expected;

  if (!ok) {
    failed++;
  }

  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ->  ${shown}`);
}

console.log(failed ? `${failed} failed` : 'all passed', { wrongDefault, numericEnum, resultTypes: resultTypes.length });
