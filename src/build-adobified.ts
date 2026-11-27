import { fileURLToPath } from 'node:url'

import type { Json, JsonFunc } from './types.js'
import toEs3Script from './to-es3-script.js'
import { adobify } from './util/transpile.js'
import { readSync } from './util/fs-util.js'
import esnextShimSource from './esnext-shim.js'

/*** Shim ***/

let shim: string | undefined

export function getShim(): string {
    shim ??= readSync(fileURLToPath(import.meta.resolve('extendscript-es5-shim'))) + '\n' + esnextShimSource
    return shim
}

export default function buildAdobified<A extends Json[]>(
    config: { readonly source: JsonFunc<A, Json | void>, readonly polyfills?: boolean },
    args: A,
    serializeResult: boolean
) {
    const { source } = config
    if (Object.prototype.toString.call(source) !== '[object Function]')
        throw new TypeError('The script source must be a synchronous function')

    const script = toEs3Script(source)
    const includes = config.polyfills ? [getShim()] : []

    return adobify(script, includes, {
        handleErrors: serializeResult,
        writeResults: serializeResult
    }, ...args)
}
