import os from 'node:os'
import path from 'node:path'

import type { JsonFunc, CreateScriptConfig } from './types.js'
import buildAdobified from './build-adobified.js'
import { write, writeSync } from './util/fs-util.js'
import { findAfterEffects, findAfterEffectsSync, AfterEffectsMissingError, getWindowsSupportDir } from './api/common.js'

/*** Platform ***/

const isMac = os.platform() === 'darwin'

const PROGRAM_DIR = isMac
    ? path.resolve('/Applications')
    : path.resolve('C:/Program Files/Adobe')

/*** Helper ***/

function resolveCreateScriptConfig(
    input: [source: JsonFunc<[], void>, scriptName: string] | [config: CreateScriptConfig]
): CreateScriptConfig {

    if (input.length === 1) {
        const [config] = input
        return config
    }

    const [source, scriptName] = input

    const config: CreateScriptConfig = {
        source,
        prependEsnextShim: true,
        serializeResult: false,
        scriptName
    }

    return config
}

function buildScriptAdobified(config: CreateScriptConfig) {
    // installed scripts never round-trip results back to node
    const { adobified } = buildAdobified(config, [], false)
    return adobified
}

/*** Main ***/

function createScriptSync(
    ...input: [source: JsonFunc<[], void>, scriptName: string] | [config: CreateScriptConfig]
): void {

    const config = resolveCreateScriptConfig(input)
    const adobified = buildScriptAdobified(config)

    if (path.isAbsolute(config.scriptName)) {
        writeSync(config.scriptName, adobified)
        return
    }

    const programDir = config.appPath || PROGRAM_DIR
    const aeUrl = findAfterEffectsSync(programDir, isMac)
    if (!aeUrl)
        throw new AfterEffectsMissingError()

    const scriptsDir = path.join(isMac ? path.dirname(aeUrl) : getWindowsSupportDir(aeUrl), 'Scripts')
    const jsxUrl = path.join(scriptsDir, config.scriptName)

    writeSync(jsxUrl, adobified)
}

async function createScript(
    ...input: [source: JsonFunc<[], void>, scriptName: string] | [config: CreateScriptConfig]
): Promise<void> {

    const config = resolveCreateScriptConfig(input)
    const adobified = buildScriptAdobified(config)

    if (path.isAbsolute(config.scriptName)) {
        await write(config.scriptName, adobified)
        return
    }

    const programDir = config.appPath || PROGRAM_DIR
    const aeUrl = await findAfterEffects(programDir, isMac)
    if (!aeUrl)
        throw new AfterEffectsMissingError()

    const scriptsDir = path.join(isMac ? path.dirname(aeUrl) : getWindowsSupportDir(aeUrl), 'Scripts')
    const jsxUrl = path.join(scriptsDir, config.scriptName)

    await write(jsxUrl, adobified)
}

/*** Exports ***/

export {
    createScript,
    createScriptSync
}
