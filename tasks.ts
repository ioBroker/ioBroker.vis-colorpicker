/*!
 * Build of the vis-2 (React) widget set. Executed with `tsx` (see the scripts in package.json) and type checked
 * by the tsconfig.json of the root with `npm run check`.
 *
 * Careful with the `widgets/` folder: unlike a pure vis-2 widget set it is NOT generated here. It also holds the
 * vis-1 widget set (`widgets/colorpicker.html` and `widgets/colorpicker/**`), which is maintained by hand and
 * still shipped for vis. Only the sub folder of the React build is deleted and rebuilt.
 *
 * `tsx tasks.ts`              everything: sync the vis-1 version, clean, npm install, tsc + vite, copy
 * `tsx tasks.ts --build`      only tsc + vite
 * `tsx tasks.ts --copy-files` only the copy into widgets/
 * `tsx tasks.ts --version`    only the version and the copyright year of the vis-1 set
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildReact, copyFiles, deleteFoldersRecursive, npmInstall } from '@iobroker/build-tools';

/** Where the built React widget set ends up. Must match `common.visWidgets.*.url` in io-package.json. */
const TARGET = 'widgets/vis-2-widgets-colorpicker';

/** Folder of the React project, relative to this file */
const SRC = 'src-widgets/';

function copyAllFiles(): void {
    // index.html is only used by the development server.
    // The exclusion needs the same base folder as the include pattern, because the part before the first "*" is removed
    copyFiles([`${SRC}build/**/*`, `!${SRC}build/index.html`], `${TARGET}/`);
}

/** tsc checks the types first, then vite builds the bundle */
function compile(): Promise<void> {
    return buildReact(`${__dirname}/${SRC}`, { rootDir: __dirname, vite: true, tsc: true });
}

/** Keeps the version and the copyright year in the vis-1 widget set in sync with package.json */
function syncLegacyVersion(): void {
    const { version } = JSON.parse(readFileSync(`${__dirname}/package.json`, 'utf8')) as { version: string };
    const year = new Date().getFullYear();

    const file = 'widgets/colorpicker.html';
    const content = readFileSync(`${__dirname}/${file}`, 'utf8');
    const updated = content
        .replace(/version: "\d+\.\d+\.\d+"/g, `version: "${version}"`)
        .replace(/version: '\d+\.\d+\.\d+',/g, `version: '${version}',`)
        .replace(/Copyright (\d{4})-\d{4}/g, `Copyright $1-${year}`);
    if (content !== updated) {
        writeFileSync(`${__dirname}/${file}`, updated);
        console.log(`${file} updated`);
    }
}

/**
 * Reports a failed stage and ends the process with a non-zero exit code
 *
 * @param e the error that was thrown
 */
function fail(e: unknown): never {
    console.error(`Error by build: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
}

if (process.argv.includes('--copy-files')) {
    copyAllFiles();
} else if (process.argv.includes('--build')) {
    compile().catch(fail);
} else if (process.argv.includes('--version')) {
    syncLegacyVersion();
} else {
    syncLegacyVersion();
    deleteFoldersRecursive(`${__dirname}/${SRC}build`);
    deleteFoldersRecursive(`${__dirname}/${TARGET}`);
    npmInstall(`${__dirname}/${SRC}`)
        .then(() => compile())
        .then(() => copyAllFiles())
        .catch(fail);
}
