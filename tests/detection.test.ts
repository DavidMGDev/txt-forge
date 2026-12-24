import { expect, test } from 'vitest';
import { detectCodebase } from '$lib/processor';
import { makeProject } from './project';

const detect = async (files: Record<string, string>) => {
    const { ids } = await detectCodebase(await makeProject(files));
    return ids.sort();
};

test('a framework is detected from package.json dependencies', async () => {
    const ids = await detect({
        'package.json': JSON.stringify({ dependencies: { react: '19' }, devDependencies: { typescript: '5' } }),
        'src/App.tsx': ''
    });
    expect(ids).toEqual(['react', 'typescript']);
});

test('a package.json without typescript is a JavaScript project', async () => {
    expect(await detect({ 'package.json': '{}' })).toEqual(['javascript']);
});

test('a broken package.json does not stop detection of the rest', async () => {
    const ids = await detect({ 'package.json': '{ not json', 'db/schema.sql': '' });
    expect(ids).toEqual(['sql']);
});

test('Spring Boot in pom.xml also means Java', async () => {
    const ids = await detect({ 'pom.xml': '<artifactId>spring-boot-starter-web</artifactId>' });
    expect(ids).toEqual(['java', 'spring-boot']);
});

test('Python is detected from requirements.txt, without a package manager file', async () => {
    expect(await detect({ 'requirements.txt': 'requests' })).toContain('python');
});

test('SQL, shell and HTML are found in subfolders, but not inside node_modules', async () => {
    const files = { 'package.json': '{}', 'db/a.sql': '', 'scripts/a.sh': '', 'web/a.html': '' };
    expect(await detect(files)).toEqual(['bash-shell', 'html-css', 'javascript', 'sql']);
    expect(await detect({ 'package.json': '{}', 'node_modules/x/a.sql': '' })).toEqual(['javascript']);
});

test('git status says whether TXT-Forge is already in .gitignore', async () => {
    const status = async (files: Record<string, string>) =>
        (await detectCodebase(await makeProject(files))).gitStatus;
    expect(await status({ 'a.txt': '' })).toBe('none');
    expect(await status({ '.git/HEAD': '' })).toBe('clean');
    expect(await status({ '.git/HEAD': '', '.gitignore': 'TXT-Forge/' })).toBe('ignored');
});
