import fs from 'fs/promises';
import path from 'path';
import { expect, test } from 'vitest';
import { exportedFiles, forge, makeProject } from './project';

test('an export writes a tree plus the sources, and marks what is included', async () => {
    const dir = await makeProject({ 'src/a.ts': 'const a = 1;', 'notes.md': 'notes' });
    const { result, output } = await forge(dir, { templateIds: ['typescript'] });
    expect(result.files).toEqual(['Source-Tree.txt', 'Source-1 (1 Files).txt']);
    expect(output['Source-1 (1 Files).txt']).toContain('const a = 1;');
    expect(output['Source-Tree.txt']).toContain('a.ts  [✓]');
    expect(output['Source-Tree.txt']).toContain('notes.md  [-]');
});

test('files are spread over several outputs when they do not fit in one', async () => {
    const dir = await makeProject({ 'a.txt': 'a'.repeat(700), 'b.txt': 'b'.repeat(700), 'c.txt': 'c'.repeat(700) });
    const { result, output } = await forge(dir, { maxChars: 1000 });
    expect(result.files).toHaveLength(4);
    expect(exportedFiles(output)).toEqual(['a.txt', 'b.txt', 'c.txt']);
});

test('a file over the limit is cut before a declaration and loses nothing', async () => {
    const source = Array.from({ length: 40 }, (_, i) => `function f${i}() {\n    return ${i};\n}`).join('\n');
    const dir = await makeProject({ 'big.js': source });
    const { result, output } = await forge(dir, { maxChars: 700 });
    const parts = result.files.slice(1).map(name => {
        const [, body] = output[name].split(/File: .+\n=+\n\n/);
        return body.slice(0, -2); // the blank line written after each part
    });
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join('')).toBe(source);
    for (const part of parts.slice(1)) expect(part.trimStart()).toMatch(/^function /);
});

test('single file mode puts the tree and every source in one file', async () => {
    const dir = await makeProject({ 'a.txt': 'a'.repeat(700), 'b.txt': 'b'.repeat(700) });
    const { result, output } = await forge(dir, { maxChars: 1000, disableSplitting: true });
    expect(result.files).toEqual(['Source-1 (Full Context).txt']);
    expect(output[result.files[0]]).toContain('--- PROJECT STRUCTURE ---');
    expect(exportedFiles(output)).toEqual(['a.txt', 'b.txt']);
});

test('clipboard mode returns the text and writes nothing', async () => {
    const dir = await makeProject({ 'a.txt': 'hello' });
    const { result } = await forge(dir, { saveMode: 'clipboard' });
    expect(result.clipboardText).toContain('hello');
    expect(await fs.readdir(dir)).toEqual(['a.txt']);
});

test('binary files are left out, by extension or by content', async () => {
    const dir = await makeProject({
        'a.txt': 'text',
        'logo.png': 'not really an image',
        'data.txt': Buffer.from([65, 0, 66])
    });
    const { output } = await forge(dir);
    expect(exportedFiles(output)).toEqual(['a.txt']);
});

test('saving in the project adds TXT-Forge to .gitignore once', async () => {
    const dir = await makeProject({ '.gitignore': 'dist', 'a.txt': 'a' });
    expect((await forge(dir)).result.gitIgnoreModified).toBe(true);
    expect((await forge(dir)).result.gitIgnoreModified).toBe(false);
    expect(await fs.readFile(path.join(dir, '.gitignore'), 'utf-8')).toBe('dist\nTXT-Forge/');
});

test('a project with nothing to export fails with a message', async () => {
    const dir = await makeProject({ 'notes.md': 'notes' });
    const { result } = await forge(dir, { templateIds: ['typescript'] });
    expect(result).toMatchObject({ success: false, message: 'No matching files found.' });
});
