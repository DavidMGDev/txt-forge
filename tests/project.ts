import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { onTestFinished } from 'vitest';
import { processFiles, type ProcessConfig } from '$lib/processor';

/** Writes `files` into a temporary project that is deleted when the test ends. */
export async function makeProject(files: Record<string, string | Buffer>): Promise<string> {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'txt-forge-test-'));
    onTestFinished(() => fs.rm(dir, { recursive: true, force: true }));
    for (const [name, content] of Object.entries(files)) {
        await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
        await fs.writeFile(path.join(dir, name), content);
    }
    return dir;
}

/** Runs an export and returns what was written, by file name. */
export async function forge(dir: string, config: Partial<ProcessConfig> = {}) {
    const result = await processFiles({
        sourceDir: dir,
        saveMode: 'root',
        templateIds: [],
        maxChars: 75000,
        ...config
    });
    const output: Record<string, string> = {};
    if (result.success && config.saveMode !== 'clipboard') {
        for (const name of result.files) {
            output[name] = await fs.readFile(path.join(result.outputPath, name), 'utf-8');
        }
    }
    return { result, output };
}

/** The source files whose content is in the export. */
export function exportedFiles(output: Record<string, string>): string[] {
    const headers = Object.values(output).flatMap(text => [...text.matchAll(/^File: (.+)$/gm)]);
    return headers.map(match => match[1].replace(/\\/g, '/')).sort();
}
