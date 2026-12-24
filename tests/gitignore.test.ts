import { execFileSync } from 'child_process';
import { expect, test } from 'vitest';
import { createIgnoreChecker } from '$lib/gitignore';
import { exportedFiles, forge, makeProject } from './project';

const project = {
    '.gitignore': '# local\n*.log\n/root-only.txt\nsecret-*.txt\nprivate/\n!keep.log\nconfig/*.json\n**/cache.txt\n',
    'main.txt': '',
    'debug.log': '',
    'keep.log': '',
    'root-only.txt': '',
    'secret-key.txt': '',
    'private/a.txt': '',
    'private/keep.log': '',
    'config/prod.json': '',
    'sub/.gitignore': 'local.txt\n!debug.log\n',
    'sub/local.txt': '',
    'sub/debug.log': '',
    'sub/root-only.txt': '',
    'sub/deep/cache.txt': '',
    'sub/deep/local.txt': ''
};

test('the checker agrees with git', async () => {
    const dir = await makeProject(project);
    const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf-8' });
    git('init', '-q');
    const ignoredByGit = git('-c', 'core.excludesFile=', 'ls-files', '--others', '--ignored', '--exclude-standard').trim().split('\n');
    const isIgnored = createIgnoreChecker(dir);
    expect(Object.keys(project).filter(name => isIgnored(name)).sort()).toEqual(ignoredByGit.sort());
});

test('files covered by .gitignore are not exported', async () => {
    const dir = await makeProject(project);
    const { output } = await forge(dir);
    expect(exportedFiles(output)).toEqual([
        '.gitignore', 'keep.log', 'main.txt', 'sub/.gitignore', 'sub/debug.log', 'sub/root-only.txt'
    ]);
});

test('an include rule still exports a file covered by .gitignore', async () => {
    const dir = await makeProject({ '.gitignore': 'notes.txt', 'a.txt': 'a', 'notes.txt': 'notes' });
    const { output } = await forge(dir, { selectionRules: { 'notes.txt': 'include' } });
    expect(exportedFiles(output)).toContain('notes.txt');
});
