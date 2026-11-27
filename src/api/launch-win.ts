import path from 'node:path'
import { randomUUID } from 'node:crypto'

import { exec, execFileSync, execSync } from 'node:child_process'
import { promisify } from 'node:util'
import { write, writeSync, tryUnlink, tryUnlinkSync } from '../util/fs-util.js'
import { parseResults, execFileAsync, CMD_RES_DIR, getWindowsSupportDir } from './common.js'
import type { Logger } from '../types.js'

/* afterfx.exe flags

-r run a script
-ro ??
-s run code provided as string
-so ??
-m import file
-re render engine
-noui don't show the ui
*/

const execAsync = promisify(exec)

// Keep the existing two-step launch: start the GUI, then run the JSX via
// AfterFX.com. The GUI process can stay open, so bound the startup wait.
function execSetup(jsxUrl: string, aeUrl: string, renderEngine: boolean) {
    const cwd = getWindowsSupportDir(aeUrl)
    return {
        openCmd: renderEngine ? 'afterfx.exe -re' : 'afterfx.exe',
        runCmd: path.join(cwd, 'AfterFX.com'),
        runArgs: ['-r', jsxUrl],
        runOptions: { cwd },
        openOptions: { cwd, timeout: 10000 }
    }
}

function writeJsxSync(jsxTxt: string) {
    const jsxUrl = path.join(CMD_RES_DIR, `ae-command-${randomUUID()}.jsx`)

    writeSync(jsxUrl, jsxTxt)

    return jsxUrl
}

async function writeJsx(jsxTxt: string) {
    const jsxUrl = path.join(CMD_RES_DIR, `ae-command-${randomUUID()}.jsx`)

    await write(jsxUrl, jsxTxt)

    return jsxUrl
}

function executeJsxSync(jsxUrl: string, aeUrl: string, resultUrl: string | null, logger: Logger | undefined, renderEngine: boolean) {

    const { openCmd, runCmd, runArgs, runOptions, openOptions } = execSetup(jsxUrl, aeUrl, renderEngine)

    try {
        try {
            execSync(openCmd, { ...openOptions, stdio: 'ignore' })
        } catch {
            // The GUI may still be running when the startup wait expires.
        }
        execFileSync(runCmd, runArgs, { ...runOptions, stdio: 'ignore' })
        return parseResults(resultUrl, logger)
    } finally {
        tryUnlinkSync(jsxUrl)
        if (resultUrl !== null)
            tryUnlinkSync(resultUrl)
    }
}

async function executeJsx(jsxUrl: string, aeUrl: string, resultUrl: string | null, logger: Logger | undefined, renderEngine: boolean) {
    const { openCmd, runCmd, runArgs, runOptions, openOptions } = execSetup(jsxUrl, aeUrl, renderEngine)

    try {
        try {
            await execAsync(openCmd, openOptions)
        } catch {
            // See the synchronous launcher.
        }
        await execFileAsync(runCmd, runArgs, runOptions)
        return parseResults(resultUrl, logger)
    } finally {
        await tryUnlink(jsxUrl)
        if (resultUrl !== null)
            await tryUnlink(resultUrl)
    }
}

// Exports

export function launchWinSync(adobified: string, aeUrl: string, resultUrl: string | null, logger: Logger | undefined, renderEngine: boolean) {

    const jsxUrl = writeJsxSync(adobified)

    return executeJsxSync(jsxUrl, aeUrl, resultUrl, logger, renderEngine)
}

export async function launchWin(adobified: string, aeUrl: string, resultUrl: string | null, logger: Logger | undefined, renderEngine: boolean) {

    const jsxUrl = await writeJsx(adobified)

    return executeJsx(jsxUrl, aeUrl, resultUrl, logger, renderEngine)
}
