import fs from 'fs';
import path from 'path';
import ignore, { type Ignore } from 'ignore';

export type IgnoreChecker = (relPath: string, isDirectory?: boolean) => boolean;

/**
 * Answers whether git would ignore a path, using every .gitignore from rootDir down.
 * `extraPatterns` are read as if they came first in the root .gitignore.
 * shortcut: a .gitignore above rootDir is not read, add it if people export subfolders of a repo.
 */
export function createIgnoreChecker(rootDir: string, extraPatterns: string[] = []): IgnoreChecker {
    const rulesByFolder = new Map<string, Ignore>();
    const ignoredFolders = new Map<string, boolean>();

    const rulesOf = (folder: string): Ignore => {
        let rules = rulesByFolder.get(folder);
        if (!rules) {
            rules = ignore();
            if (folder === '') rules.add(extraPatterns);
            try {
                rules.add(fs.readFileSync(path.join(rootDir, folder, '.gitignore'), 'utf-8'));
            } catch { } // no .gitignore in this folder
            rulesByFolder.set(folder, rules);
        }
        return rules;
    };

    const check: IgnoreChecker = (relPath, isDirectory = false) => {
        const known = isDirectory ? ignoredFolders.get(relPath) : undefined;
        if (known !== undefined) return known;

        const parts = relPath.split('/');
        // Like git: nothing inside an ignored folder can be brought back.
        let ignored = parts.length > 1 && check(parts.slice(0, -1).join('/'), true);
        if (!ignored) {
            // From the root down, so the .gitignore closest to the file has the last word.
            for (let i = 0; i < parts.length; i++) {
                const target = parts.slice(i).join('/') + (isDirectory ? '/' : '');
                const match = rulesOf(parts.slice(0, i).join('/')).test(target);
                if (match.ignored) ignored = true;
                if (match.unignored) ignored = false;
            }
        }
        if (isDirectory) ignoredFolders.set(relPath, ignored);
        return ignored;
    };
    return check;
}
