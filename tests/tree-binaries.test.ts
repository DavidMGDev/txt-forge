import { expect, test } from 'vitest';
import { forge, makeProject } from './project';

test('the tree lists binary files in subfolders too', async () => {
    const dir = await makeProject({ 'a.txt': 'a', 'logo.png': 'x', 'assets/img/icon.png': 'x' });
    const { output } = await forge(dir);
    expect(output['Source-Tree.txt']).toContain('logo.png  [-]');
    expect(output['Source-Tree.txt']).toContain('icon.png  [-]');
});
