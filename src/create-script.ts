import os from 'node:os'
import path from 'node:path'

import type { CreateScriptOptions } from './types.js'
import buildAdobified from './build-adobified.js'
import { write, writeSync } from './util/fs-util.js'
import { findAfterEffects, findAfterEffectsSync, AfterEffectsMissingError, getWindowsSupportDir } from './api/common.js'

/*** Platform ***/

const isMac = os.platform() === 'darwin'

const PROGRAM_DIR = isMac
    ? path.resolve('/Applications')
    : path.resolve('C:/Program Files/Adobe')

function resolveInstalledScriptPath(aeUrl: string | null, scriptPath: string): string {
    if (aeUrl === null)
        throw new AfterEffectsMissingError()

    const installDir = isMac ? path.dirname(aeUrl) : getWindowsSupportDir(aeUrl)
    return path.join(installDir, 'Scripts', scriptPath)
}

export function createScriptSync(options: CreateScriptOptions): string {
    const { installDir = PROGRAM_DIR, scriptPath } = options
    const { adobified } = buildAdobified(options, [], false)
    const destination = path.isAbsolute(scriptPath)
        ? scriptPath
        : resolveInstalledScriptPath(findAfterEffectsSync(installDir, isMac), scriptPath)

    writeSync(destination, adobified)
    return destination
}

export async function createScript(options: CreateScriptOptions): Promise<string> {
    const { installDir = PROGRAM_DIR, scriptPath } = options
    const { adobified } = buildAdobified(options, [], false)
    const destination = path.isAbsolute(scriptPath)
        ? scriptPath
        : resolveInstalledScriptPath(await findAfterEffects(installDir, isMac), scriptPath)

    await write(destination, adobified)
    return destination
}
