import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import {
    readSync,
    readDir,
    readDirSync,
    isAccessibleDirSync,
    isAccessibleDir,
    isAccessibleFileSync,
    isAccessibleFile
} from '../util/fs-util.js'

import type { AfterEffectsResults, ErrorJson, Logger } from '../types.js'

import os from 'node:os'
import jsesc from 'jsesc'
import path from 'node:path'

export const execFileAsync = promisify(execFile)

export function escaped(str: string) {
    return jsesc(str, { quotes: 'double' })
}

// Command & Response Directory

// Switch these comments when testings
export const CMD_RES_DIR = process.env.NODE_ENV?.includes('test') ? path.join(process.cwd(), 'cmd-res-test') : os.tmpdir()

// Errors

export class AfterEffectsMissingError extends Error {
    constructor(message?: string) {
        super('After Effects could not be found.' + (message ? '\n' + message : ''))
        this.name = 'AfterEffectsMissing'
    }
}

export class NoResultError extends Error {
    constructor(message: string) {
        super('Could not get results from After Effects. Ensure that "Preferences" >' +
            ' "General" > "Allow Scripts" to Write Files and Access Network is enabled,' +
            ' and that you have write permissions to temporary folders.' +
            (message ? '\n' + message : ''))

        this.name = 'NoResultError'
    }
}

export class AfterEffectsScriptError extends Error {
    constructor(err: ErrorJson) {
        super('Script execution error inside of After Effects' + (err.message ? ': ' + err.message : '.'))
        this.name = 'AfterEffectsScriptError'
        if (err.stack)
            this.stack = err.stack
    }
}

// Find After Effects

export function getWindowsSupportDir(aeUrl: string): string {
    const dir = path.dirname(aeUrl)
    return path.extname(aeUrl).toLowerCase() === '.exe' ? dir : path.join(dir, 'Support Files')
}

function windowsExecutable(dir: string): string {
    return path.join(dir, 'Support Files', 'AfterFX.exe')
}

function afterEffectsNameMatch(url: string) {

    const ext = path.extname(url)
    const basename = path.basename(url, ext)

    const key = 'Adobe After Effects'

    return basename.includes(key)

}

async function tryReadDir(dir: string): Promise<string[]> {
    try {
        return await readDir(dir)
    } catch {
        return []
    }
}

function tryReadDirSync(dir: string): string[] {
    try {
        return readDirSync(dir)
    } catch {
        return []
    }
}

async function getAfterEffectsInDir(dir: string, isMac: boolean) {

    if (!isMac && await isAccessibleFile(windowsExecutable(dir)))
        return windowsExecutable(dir)

    const EXT = isMac ? '.app' : '.lnk'
    // In Mac, The After Effects program is really just another Directory, so we
    // cant check if it's an accessible file.
    const isAccessible = isMac ? isAccessibleDir : isAccessibleFile

    const names = await tryReadDir(dir)
    for (const name of names) {
        const url = path.join(dir, name)

        if (await isAccessible(url) && afterEffectsNameMatch(url) && url.endsWith(EXT))
            return url
    }

    return null
}

function getAfterEffectsInDirSync(dir: string, isMac: boolean) {

    if (!isMac && isAccessibleFileSync(windowsExecutable(dir)))
        return windowsExecutable(dir)

    const EXT = isMac ? '.app' : '.lnk'
    const isAccessible = isMac ? isAccessibleDirSync : isAccessibleFileSync

    const names = tryReadDirSync(dir)
    for (const name of names) {
        const url = path.join(dir, name)

        if (isAccessible(url) && afterEffectsNameMatch(url) && url.endsWith(EXT))
            return url
    }

    return null
}

export async function findAfterEffects(dir: string, isMac: boolean): Promise<string | null> {

    let afterEffects = await getAfterEffectsInDir(dir, isMac)
    if (afterEffects)
        return afterEffects

    const names = await tryReadDir(dir)
    for (const name of names) {

        const url = path.join(dir, name)

        if (await isAccessibleDir(url) && afterEffectsNameMatch(url))
            afterEffects = await findAfterEffects(url, isMac)

        if (afterEffects)
            break

    }

    return afterEffects

}

export function findAfterEffectsSync(dir: string, isMac: boolean): string | null {

    let afterEffects = getAfterEffectsInDirSync(dir, isMac)
    if (afterEffects)
        return afterEffects

    const names = tryReadDirSync(dir)
    for (const name of names) {

        const url = path.join(dir, name)

        if (isAccessibleDirSync(url) && afterEffectsNameMatch(url))
            afterEffects = findAfterEffectsSync(url, isMac)

        if (afterEffects)
            break

    }

    return afterEffects

}

// Parse Results

export function parseResults(resultUrl: string | null, logger: Logger | undefined): AfterEffectsResults | null {

    // Adobe doesn't have a JSON object, but it does have a function called 'toSource()'
    // which returns an eval()ible string that describes a javascript object. After
    // Effects writes the results file as 'module.exports = ' + results.toSource(),
    // so it must be evaluated with a CommonJS-style module shim, as require() would.

    if (resultUrl === null)
        return null

    let results: AfterEffectsResults

    try {
        const src = readSync(resultUrl)
        const moduleShim = { exports: null as unknown as AfterEffectsResults }
        new Function('module', 'exports', src)(moduleShim, moduleShim.exports)
        results = moduleShim.exports
    } catch (err: any) {
        throw new NoResultError(err.message)
    }

    if (!results || typeof results !== 'object')
        throw new NoResultError('results file did not contain a results object')

    const { error, logs = [] } = results

    for (const log of logs)
        logger?.(...log) // each console.log call's arguments are stored as an array

    if (error)
        throw new AfterEffectsScriptError(error)

    return results
}
