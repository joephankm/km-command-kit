import config from '../configs/manualLogConfig';
import type { CmdManualDefinition, CmdManualSectionName } from '../types/manualLogTypes';
import type { GroupedOrFlat } from '../types/parseCommandTypes';
import layoutPrinter from './layoutPrinter';

/**
 * A titled group of definitions, keyed by their name.
 */
type DefGroup<D> = { title: string; items: Record<string, D> };

/**
 * One item, a list of plain items, or a list of labeled items.
 */
type ItemListData = string | readonly string[] | readonly Record<string, unknown>[] | undefined;

type PrintGroupedListOptions<D, I extends Record<string, unknown>> = {
  /** The title the list is printed under when the definitions are given flat. */
  title: string;
  /** The section the definitions belong to, whose layout and styles they are printed in. */
  section: 'commands' | 'arguments' | 'options';
  /** Map one definition, with its name, to an item of the list. */
  mapItem: (name: string, def: D) => I;
  /** The field of each item's label, the fields of its label columns, or a picker of either. */
  labelField?: string | string[] | ((items: I[]) => string | string[]);
  /** The field each item's content is read from. */
  contentField?: string;
  /** Whether the definitions are printed for an error, in the error styles. */
  isError?: boolean;
  /** The names of the definitions to print, every one of them when not given. */
  include?: string[];
};

/**
 * The options of printing one item or a list of items: the title, the section they belong to, and
 * the fields labeled items are read from.
 */
type HandleItemsOptions = {
  /** The title of every form, or the titles of one item and of a list. */
  title: string | [single: string, plural: string];
  /** The section the items belong to, whose styles they are printed in. */
  section: Exclude<CmdManualSectionName, 'error'>;
  /** The field each labeled item's label is read from. */
  labelField?: string;
  /** The field each labeled item's content is read from. */
  contentField?: string;
  /** Whether the items are printed for an error, in the error styles. */
  isError?: boolean;
};

/**
 * The options of printing one section.
 */
type SectionLogOptions = {
  /** Whether the section is printed for an error, in the error styles. */
  isError?: boolean;
};

/**
 * The options of printing a section of definitions, which also choose the definitions it prints.
 */
type DefSectionLogOptions = SectionLogOptions & {
  /** The names of the definitions to print, every one of them when not given. */
  include?: string[];
};

/**
 * Create a section log, with a method to print each section of a command's manual.
 */
export default ({
  description,
  command,
  usages,
  examples,
  definitions,
  options,
  arguments: args,
}: CmdManualDefinition) => {
  const { sections } = config;
  const { printItem, printList, printPlainList } = layoutPrinter(config);

  /**
   * Print one item, a list of plain items, or a list of labeled items.
   */
  const handleItemList = (
    data: ItemListData,
    { title, section, labelField, contentField, isError }: HandleItemsOptions
  ) => {
    if (!data?.length) return;

    const [singleTitle, pluralTitle] = typeof title === 'string' ? [title, title] : title;

    // A single item sits on the title's line.
    if (typeof data === 'string') {
      printItem({ title: singleTitle, content: data }, { section, layout: 'descriptionInline', isError });
      return;
    }

    // Plain items have no label, so they are printed as a plain list.
    if (typeof data[0] === 'string') {
      printPlainList({ title: pluralTitle, items: data as string[] }, { section, isError });
      return;
    }

    printList(
      { title: pluralTitle, items: data as Record<string, unknown>[] },
      { section, layout: 'definitionList', labelField, contentField, isError }
    );
  };

  /**
   * Join the command, when given, to one item, each plain item, or each labeled item's field.
   */
  const joinCommand = (data: ItemListData, field: string): ItemListData => {
    if (!command || !data) return data;

    const join = (text: string) => `${command} ${text}`;
    if (typeof data === 'string') return join(data);

    return (data as readonly (string | Record<string, unknown>)[]).map(item =>
      typeof item === 'string' ? join(item) : { ...item, [field]: join(item[field] as string) }
    ) as ItemListData;
  };

  /**
   * Print definitions given flat or in groups.
   */
  const handleColumnList = <D, I extends Record<string, unknown>>(
    data: GroupedOrFlat<D> | undefined,
    {
      title,
      section,
      mapItem,
      labelField = 'name',
      contentField = 'description',
      isError,
      include,
    }: PrintGroupedListOptions<D, I>
  ) => {
    if (!data) return;

    const toItems = (defs: Record<string, D>) =>
      Object.keys(defs).reduce<I[]>((items, name) => {
        if (!include || include.includes(name)) {
          items.push(mapItem(name, defs[name]!));
        }

        return items;
      }, []);

    const groups = Array.isArray(data)
      ? (data as DefGroup<D>[]).map(group => ({ title: group.title, items: toItems(group.items) }))
      : [{ title, items: toItems(data as Record<string, D>) }];

    // A picker of the label fields is given every group's items at once, so all groups share them.
    if (typeof labelField === 'function') {
      labelField = labelField(groups.flatMap(group => group.items));
    }

    for (const group of groups) {
      printList(group, { section, layout: sections[section]?.layout, labelField, contentField, isError });
    }
  };

  return {
    /**
     * Print the Description section, describing what the command does.
     */
    description: ({ isError }: SectionLogOptions = {}) =>
      printItem(
        { title: 'Description', content: description },
        { section: 'description', layout: sections.description?.layout, isError }
      ),

    /**
     * Print the Usages section, listing the forms of a call to the command.
     */
    usages: ({ isError }: SectionLogOptions = {}) => {
      // With no usages, the command is the usage, with placeholders for what it takes.
      const fullUsages =
        command && !usages
          ? [command, args && '[ARGUMENTS]', options && '[OPTIONS]'].filter(Boolean).join(' ')
          : joinCommand(usages, 'usage');

      handleItemList(fullUsages, { title: ['Usage', 'Usages'], section: 'usages', contentField: 'usage', isError });
    },

    /**
     * Print the Examples section, listing sample calls to the command.
     */
    examples: ({ isError }: SectionLogOptions = {}) =>
      handleItemList(joinCommand(examples, 'example'), {
        title: ['Example', 'Examples'],
        section: 'examples',
        contentField: 'example',
        isError,
      }),

    /**
     * Print the Options section, listing each option with its short name and description.
     */
    options: ({ isError, include }: DefSectionLogOptions = {}) =>
      handleColumnList(options, {
        title: 'Options',
        section: 'options',
        mapItem: (name, def) => ({
          short: def.short ? `-${def.short}` : undefined,
          name: `--${name}`,
          description: def.description,
        }),
        labelField: items => (items.some(item => item.short) ? ['short', 'name'] : 'name'),
        isError,
        include,
      }),

    /**
     * Print the Arguments section, listing each argument with its description.
     */
    arguments: ({ isError, include }: DefSectionLogOptions = {}) =>
      handleColumnList(args, {
        title: 'Arguments',
        section: 'arguments',
        mapItem: (name, def) => ({ name: `<${name}>`, description: def.description }),
        isError,
        include,
      }),

    /**
     * Print the Definitions section, showing each block the command defines under its label.
     */
    definitions: ({ isError }: SectionLogOptions = {}) => {
      // Every block is a definition block of its own.
      for (const { label, content } of definitions ?? []) {
        printItem({ title: label, content }, { section: 'definitions', layout: 'descriptionBlock', isError });
      }
    },
  };
};
