---
name: stringValue
description:
  Validate string inputs with per-value options and parse them into strings, numbers, booleans, or arrays.
labels: ['string', 'value', 'parse', 'validate', 'env', 'url', 'input', 'argument']
version: 1.0.1
updated: 2026-12-11
---

# String Value

## Overview

`stringValue` validates string input and, when requested, converts it to a number, boolean, or array. The same methods
work regardless of where the input came from:

- **Command arguments** — `--port 8080`, `--tags a,b`
- **URL** — query params and path segments
- **Env** — anything read from `process.env`
- **Input values** — the value of an HTML input, which is always a string

It isn't a `shell*` util: nothing in it needs a terminal or Node, so it works in a browser as well.

Call `makeStringValue()` to create three methods:

- **`parseValue`** — validates one string and returns its parsed value, an `Error`, or `undefined` when optional input
  is missing and has no default.
- **`validateValue`** — runs the same validation and reports whether it passed, without converting the value.
- **`parseObject`** — parses selected keys from an object of strings, using separate options for each key.

---

## Quick Start

```ts
import makeStringValue from '@/utils/stringValue/makeStringValue';

enum Env {
  Dev = 'dev',
  Prod = 'prod',
}

const { parseValue, validateValue, parseObject } = makeStringValue();

parseValue(' 8080 ', { type: 'number', toNumber: true }); // 8080
parseValue('abc', { type: 'number' }); // Error: The value must be a number
parseValue('a, b', { multiple: true }); // ['a', 'b']

validateValue('maybe', { type: 'boolean' }); // { valid: false, error: Error }

const { success, values, errors } = parseObject(process.env, {
  PORT: { type: 'number', toNumber: true, required: true },
  NODE_ENV: { enumOf: Env, default: Env.Dev },
  DEBUG: { type: 'boolean', toBoolean: true },
});

if (!success) {
  // `errors` holds the `Error` of each key that failed, e.g. `errors.PORT`.
  process.exit(1);
}

values.PORT; // number
values.NODE_ENV; // Env
values.DEBUG; // boolean | undefined
```

---

## Methods

### `parseValue(value, options)`

Validates a string against its options, then parses it if validation succeeds. Returns the parsed value, an `Error`
describing the first failure, or `undefined` when the value is optional and missing without a default.

```ts
parseValue('8080', { type: 'number', toNumber: true, required: true }); // number | Error
parseValue('dev', { enumOf: Env }); // Env | Error | undefined
```

### `validateValue(value, options)`

Runs the same presence and content checks as `parseValue`, but skips conversion. Returns `{ valid: true }` or
`{ valid: false, error }`; checking `valid` narrows `error` to an `Error`.

```ts
const { valid, error } = validateValue('70000', { type: 'number', max: 65535 });

if (!valid) {
  console.error(error.message); // The value must be at most 65535
}
```

A missing value that isn't required counts as valid.

### `parseObject(values, options)`

Calls `parseValue` for each key in `options`, using the matching input from `values`. Extra input keys without options
are ignored, so a larger object such as `process.env` can be passed directly. On partial failure, `values` contains
only successful results and `errors` contains the failures by key.

| Result    | Description                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------- |
| `success` | `true` when every value passed                                                                    |
| `values`  | The parsed values — every key when `success` is `true`, only the keys that passed when it's not   |
| `errors`  | The `Error` of each key that failed, keyed by name — empty when `success` is `true`               |

Every part is always there, so the result can be destructured in one line. Checking `success` narrows `values` to its
full type, even after destructuring.

---

## Options

Each value is read by its own options. `type` picks the value's type, and decides which options it takes besides the
common ones.

### Common Options

| Option     | Type                                 | Description                                                                                  |
| ---------- | ------------------------------------ | -------------------------------------------------------------------------------------------- |
| `type`     | `'string' \| 'number' \| 'boolean'`  | Input type to validate; defaults to `'string'`, and is optional only for strings             |
| `required` | `boolean`                            | Whether missing input returns an error                                                       |
| `default`  | Parsed value or array                | Value returned for missing input when it isn't required                                      |
| `multiple` | `boolean`                            | Splits comma-separated input and returns an array                                            |
| `minCount` | `number`                             | Minimum number of items; used with `multiple`                                                |
| `maxCount` | `number`                             | Maximum number of items; used with `multiple`                                                |

`default` is checked against the result type at compile time. For example,
`{ type: 'number', toNumber: true, default: '8080' }` is a type error because the parsed result is a number.

### `string` Options

| Option    | Type                                  | Description                                                                         |
| --------- | ------------------------------------- | ----------------------------------------------------------------------------------- |
| `enumOf`  | A string enum                         | Allowed values; takes priority over `oneOf` and types the result as the enum        |
| `oneOf`   | `readonly string[]`                   | A list of allowed values                                                            |
| `pattern` | `RegExp`, `'email'` or `'phone'`      | Pattern the value must match                                                        |

`enumOf` takes priority over `oneOf` when both are set. `pattern` is checked in addition to the allowed-value check.

| Preset  | Matches                                                                                |
| ------- | -------------------------------------------------------------------------------------- |
| `email` | One non-space `@` and a dot after it, with no spaces                                    |
| `phone` | Optional leading `+` and 7–15 digits; spaces, parentheses, hyphens, and dots are allowed |

### `number` Options

| Option      | Type      | Description                                                                    |
| ----------- | --------- | ------------------------------------------------------------------------------ |
| `isInteger` | `boolean` | Whether the value must be an integer                                           |
| `less`      | `number`  | The number the value must be less than, not equal to                           |
| `greater`   | `number`  | The number the value must be greater than, not equal to                        |
| `min`       | `number`  | The smallest the value can be, itself included                                 |
| `max`       | `number`  | The largest the value can be, itself included                                  |
| `toNumber`  | `boolean` | Converts a valid number string to `number`; otherwise the result stays a string |

`less` takes priority over `max`, and `greater` over `min`, when both are set. The exclusive options reject equality;
the inclusive options accept it. Setting both isn't a type error.

### `boolean` Options

| Option      | Type                                                       | Description                                                                         |
| ----------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `allowed`   | `('trueFalse' \| 'oneZero' \| 'yesNo' \| 'tF' \| 'yN')[]`  | The forms the value can be given in. Defaults to `['trueFalse', 'oneZero']`         |
| `toBoolean` | `boolean`                                                  | Converts an accepted value to `boolean`; otherwise the result stays a string         |

| Form        | `true`   | `false`   |
| ----------- | -------- | --------- |
| `trueFalse` | `true`   | `false`   |
| `oneZero`   | `1`      | `0`       |
| `yesNo`     | `yes`    | `no`      |
| `tF`        | `t`      | `f`       |
| `yN`        | `y`      | `n`       |

Boolean forms are matched without regard to letter case. If `allowed` is set, it replaces the default forms.

---

## Behavior

### How a value is read

1. **Trim** — whitespace at both ends of the input is removed.
2. **Missing** — `undefined`, an empty string, or whitespace-only input is missing. It returns a required-value error
   when `required: true`; otherwise it returns `default`, or `undefined` if no default is set. Missing input skips the
   item-count checks.
3. **Items** — with `multiple: true`, the input is split on commas and each item is trimmed. `minCount` and `maxCount`
   are checked before validating any item. Empty items between commas are kept.
4. **Validate** — the value, or each item, is checked against its type-specific options.
5. **Parse** — after validation, the value or each item is converted when `toNumber` or `toBoolean` is set. Otherwise
   it remains a trimmed string.

### Result types

The parsed type follows the options:

| Options                                          | Type                              |
| ------------------------------------------------ | --------------------------------- |
| `{}`                                             | `string \| Error \| undefined`    |
| `{ required: true }` or `{ default: 'x' }`       | `string \| Error`                 |
| `{ enumOf: Env }`                                | `Env \| Error \| undefined`       |
| `{ type: 'number', toNumber: true }`             | `number \| Error \| undefined`    |
| `{ type: 'number' }`                             | `string \| Error \| undefined`    |
| `{ type: 'boolean', toBoolean: true }`           | `boolean \| Error \| undefined`   |
| `{ multiple: true, required: true }`             | `string[] \| Error`               |

When `multiple: true`, the selected item type becomes an array. `default` removes `undefined` from the result type, just
as `required: true` does.

### Error messages

With `multiple`, validation checks every item and combines all item failures into one `Error`:

```
2 of the items are not valid:
The value must be a number
The value must be a number
```

| Failed check               | Message                                                  |
| -------------------------- | -------------------------------------------------------- |
| `required`                 | `The value is required`                                  |
| `minCount`, `maxCount`     | `The value must have at least 2 items` / `at most 2 items` |
| `enumOf`, `oneOf`          | `The value must be one of a, b`                          |
| `pattern` preset           | `The value must be a valid email`                        |
| `pattern` `RegExp`         | `The value must match the pattern ^[a-z]+$`              |
| `number`                   | `The value must be a number`                             |
| `isInteger`                | `The value must be an integer`                           |
| `less`, `greater`          | `The value must be less than 10` / `greater than 0`      |
| `min`, `max`               | `The value must be at least 0` / `at most 10`            |
| `boolean`                  | `The value must be one of true, false, 1, 0`             |

### Gotchas

- **A `string` is trimmed too.** `' hi '` comes back as `'hi'`, and a value of only spaces counts as missing.
- **An empty item is kept.** With `multiple`, `a,,b` gives `['a', '', 'b']`, and the empty item is checked like any
  other — a `number` item fails on it.
- **`multiple` only splits on `,`.** Other separators, JSON arrays and repeated keys (`tags=a&tags=b`) aren't read yet.
- **`default` isn't checked.** It's returned as it is, without running the value's checks.
- **`required` wins over `default`.** A missing value with both returns the `required` error.
- **Letter case is ignored for `boolean`.** `TRUE`, `Yes` and `Y` are accepted. Without `toBoolean`, the value comes
  back as it was typed.
- **`number` reads what `Number` reads.** Hex (`0x1F`), binary (`0b1`), octal (`0o7`) and exponents (`1e3`) pass;
  `Infinity` doesn't.
- **`enumOf` takes string enums only.** A numeric enum doesn't compile.
- **A global `RegExp` is safe.** `pattern` is checked with `search`, so a `/g` pattern gives the same result on every
  call.
- **Inline `values` with extra keys don't compile.** `parseObject({ PORT: '1', EXTRA: 'x' }, …)` is a type error, while
  a variable like `process.env` is fine.

---

## Adding a Type

Each type is a driver in `values/`, the default export of its file, typed by `StrValueDriver`:

```ts
export default { validate, parse } satisfies StrValueDriver<StrValueNumberOptions, number | string>;
```

| Driver Function | Description                                                                         |
| --------------- | ----------------------------------------------------------------------------------- |
| `validate`      | Checks one item against the options. Returns `true`, or an `Error`. Optional        |
| `parse`         | Converts one item that passed `validate`. Without it, the item stays a string       |

Both get a single, trimmed item — `required`, `default`, `multiple` and the item counts are handled before them, in
`functions/parseValue.ts`. To add a type:

1. Add its name to `StrValueType`, and its options type to `StrValueOptionsMapping`, in `types/stringValueTypes.ts`.
2. Add its parsed item type, and a branch for it in `StrValueParsedItem`.
3. Write its driver in `values/`.
4. Add the driver to `DRIVERS` in `makeStringValue.ts`.

---

## Exports

There's no `index.ts` yet — import from the files directly.

| Export                      | Source                        | Description                                                                 |
| --------------------------- | ----------------------------- | --------------------------------------------------------------------------- |
| `makeStringValue`           | `makeStringValue.ts`          | `() => { parseValue, validateValue, parseObject }` (default export)          |
| `StrValueParsedOptions`     | `types/stringValueTypes.ts`   | Type: the options of one value, by its `type`                               |
| `StrValueParsed`            | `types/stringValueTypes.ts`   | Type: the value parsed for some options                                     |
| `StrValueValidateResult`    | `types/stringValueTypes.ts`   | Type: `{ valid, error }`, the result of `validateValue`                     |
| `StrValueParseObjectResult` | `types/stringValueTypes.ts`   | Type: `{ success, values, errors }`, the result of `parseObject`            |
| `StrValueDriver`            | `types/stringValueTypes.ts`   | Type: `{ validate?, parse? }`, the driver a value file implements           |

---

## Folder Structure

- `makeStringValue.ts` — the util: picks a value's driver by its `type` and returns the three methods.
- `functions/parseValue.ts` — `handleStringValue`, which reads one value: trims it, handles `required`, `default` and
  `multiple`, then runs a driver's `validate` and `parse`.
- `values/` — a driver per type: `string.ts`, `number.ts` and `boolean.ts`.
- `types/stringValueTypes.ts` — the options of each type, the driver, and the parsed and result types.
- `constants/validationPatterns.ts` — the regular expression of each `pattern` preset.
- `common/` — general-purpose helpers not tied to this util: splitting a list, and checking `required` and the item
  counts.
