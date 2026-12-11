import parseCommand from '@/utils/shellCommand/parseCommand/parseCommand';

// Checks what a command prints when its options or arguments fail validation, and that a valid
// input and `--help` still work. Run it with each input below:
// - `pnpm smoke`                                   `--name` and `<image>` are missing
// - `pnpm smoke --name joe`                        only `<image>` is missing
// - `pnpm smoke --name joe app a x`                one of `<tags>` is not one of its values
// - `pnpm smoke --name joe app a b --verbose`      valid, prints the parsed options and arguments
// - `pnpm smoke --name joe app`                    valid, `<tags>` has no items
// - `pnpm smoke --help`                            prints the manual

const result = parseCommand({
  options: {
    name: { type: 'string', short: 'n', required: true, description: 'The name of the build' },
    verbose: { type: 'boolean', short: 'v', description: 'Print every step' },
  },
  args: {
    image: { type: 'string', required: true, description: 'The image to build' },
    tags: { type: 'string', fromPosition: 1, oneOf: ['a', 'b'], description: 'The tags, each `a` or `b`' },
  },
  manual: {
    description: 'Build an image.',
    usages: '--name <name> <image> [<tags>...]',
    examples: ['--name joe app', '--name joe app a b'],
  },
});

console.log(result.options, result.args);
