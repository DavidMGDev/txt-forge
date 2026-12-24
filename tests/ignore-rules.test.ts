import { expect, test } from 'vitest';
import { scanDirectory, type TreeNode } from '$lib/tree';
import { exportedFiles, forge, makeProject } from './project';

test('node_modules, .git and Godot sidecar files are never exported', async () => {
    const dir = await makeProject({
        'main.js': 'main',
        'node_modules/x/index.js': 'dependency',
        '.git/config': 'git',
        'player.gd.uid': 'uid'
    });
    const { output } = await forge(dir);
    expect(exportedFiles(output)).toEqual(['main.js']);
});

test('a template limits the export to its extensions and drops its ignored folders', async () => {
    const dir = await makeProject({ 'src/a.ts': 'a', 'notes.md': 'notes', 'dist/a.ts': 'built' });
    const { output } = await forge(dir, { templateIds: ['typescript'] });
    expect(exportedFiles(output)).toEqual(['src/a.ts']);
});

test('the rule closest to the file wins', async () => {
    const dir = await makeProject({ 'src/a.ts': 'a', 'src/old/b.ts': 'b', 'src/old/keep.ts': 'keep' });
    const { output } = await forge(dir, {
        selectionRules: { src: 'include', 'src/old': 'exclude', 'src/old/keep.ts': 'include' }
    });
    expect(exportedFiles(output)).toEqual(['src/a.ts', 'src/old/keep.ts']);
});

test('an include rule brings back a file the template leaves out', async () => {
    const dir = await makeProject({ 'a.ts': 'a', 'notes.md': 'notes' });
    const { output } = await forge(dir, {
        templateIds: ['typescript'],
        selectionRules: { 'notes.md': 'include' }
    });
    expect(exportedFiles(output)).toEqual(['a.ts', 'notes.md']);
});

test('rules saved with Windows separators still match', async () => {
    const dir = await makeProject({ 'src/a.ts': 'a', 'src/b.ts': 'b' });
    const { output } = await forge(dir, { selectionRules: { 'src\\b.ts': 'exclude' } });
    expect(exportedFiles(output)).toEqual(['src/a.ts']);
});

test('the file tree marks what .gitignore covers', async () => {
    const dir = await makeProject({
        '.gitignore': '# comment\n*.log\n/secrets.json\ntmp/\n',
        'debug.log': '',
        'secrets.json': '',
        'tmp/a.txt': '',
        'sub/secrets.json': '',
        'main.ts': ''
    });
    const ignored: string[] = [];
    const collect = (nodes: TreeNode[]) => {
        for (const node of nodes) {
            if (node.isIgnored) ignored.push(node.path);
            else collect(node.children ?? []);
        }
    };
    collect(await scanDirectory(dir, dir));
    expect(ignored.sort()).toEqual(['.gitignore', 'debug.log', 'secrets.json', 'tmp']);
});
