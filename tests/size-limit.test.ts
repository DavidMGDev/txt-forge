import { expect, test } from 'vitest';
import { exportedFiles, forge, makeProject } from './project';

test('no source output is larger than maxChars', async () => {
    const files: Record<string, string> = { 'big.txt': 'word\n'.repeat(1000), 'nearly.txt': 'n'.repeat(870) };
    for (let i = 0; i < 40; i++) files[`some/long/folder/name/file-${i}.txt`] = 'x'.repeat(20);
    const dir = await makeProject(files);
    const { result, output } = await forge(dir, { maxChars: 1000 });

    for (const name of result.files.slice(1)) expect(output[name].length, name).toBeLessThanOrEqual(1000);
    expect(new Set(exportedFiles(output).map(name => name.replace(/ \(Part .*/, ''))).size).toBe(42);
});
