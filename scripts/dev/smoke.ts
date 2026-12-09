import { docLog } from '@/utils/shellLog';

// Checks `list` passes its style to `makeList`, so the markers and text are styled and the indents
// are not.

const doc = docLog({ width: 40, styles: { note: ['italic', 'cyan'] } });

const items = [
  'Check that the working tree is clean',
  { text: 'Build the project', items: ['Compile the sources', 'Bundle the output'] },
  'Upload',
];

console.log('--- no options');
doc.list(items);

console.log('--- style only');
doc.list(items, { style: 'note' });

console.log('--- error palette, numbered');
doc.list(items, { palette: 'error', numbered: true });

console.log('--- resumed at level 2, the warn palette');
doc.list([{ text: 'Pick a zone', level: 2 }], { palette: 'warn' });
