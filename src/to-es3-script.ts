import isPath from 'is-valid-path'

import { babelify } from './util/transpile.js'
import { readSync } from './util/fs-util.js'

// Types

type AnyFunc = (...args: any[]) => unknown

export type Es3Script = {
    source: string
    code: [prefixes: string, body: string]
    isFunctionExpression: boolean
}

// Helper

export function inputToSource(input: AnyFunc | Es3Script | string): string {

    let source = null

    if (typeof input === 'function')
        source = input.toString()

    else if (typeof input === 'object' && input !== null && 'source' in input) {
        // the source property may itself be a function (e.g. a ScriptConfig)
        const inner: unknown = input.source
        source = typeof inner === 'function' ? inner.toString() : inner
    }

    // If string is a path, try and read the file it's a path to.
    else if (isPath(input))
        source = readSync(input as string)

    // whatever other string it is better be valid code
    else
        source = input

    if (typeof source !== 'string')
        throw new Error('must be created with functions, urls to code files or blobs of code as a string')

    // If we're trying to use a js file that exports a single function as a source
    // we'll remove the export default so it doesn't break.
    // TODO there are probably a lot of cases this regeex doesn't support, such
    // as module.exports
    source = source.replace(/^(\s+)?export\s+default/, '')

    return source

}

function codify(isFunctionExpression: boolean, source: string): [prefixes: string, body: string] {

    if (!isFunctionExpression)
        return ['', babelify(source)]

    // Give Babel's output a recognizable boundary after its top-level helpers.
    // Babel may emit a wrapper expression instead of a plain function literal.
    const declaration = 'var __afterEffectsSource = '
    const transformed = babelify(declaration + `(\n${source}\n);`)
    const start = transformed.lastIndexOf('\n' + declaration) + 1
    if (!transformed.startsWith(declaration, start))
        throw new Error('Could not locate the transpiled script function')

    return [
        transformed.slice(0, start).trim(),
        `(${transformed.slice(start + declaration.length, -1)})`
    ]
}

function autoDetectFunctionExpression(source: string) {
    // Remove doubled whitespace
    source = source
        .replace(/\s\s/g, ' ')
        .replace(/\s\s/g, ' ') // twice, to catch odd numbers
        .trim()

    // TODO there are a lot of cases this doesn't support. Do some testing and add more.
    const result =
        // Test if Arrow Function
        /^\(((\w| |\d|,)+)?\)\s?=>/.test(source) ||
        // Test if function keyword
        /^function\s?\(((\w| |\d|,)+)?\)\s?{/.test(source)

    return result
}

// Exports

export default function toEs3Script(input: string | AnyFunc | Es3Script, isFunctionExpression?: boolean): Es3Script {

    const source = inputToSource(input)

    // if the source is a function, then this command is definetly a function
    // expression
    isFunctionExpression = typeof input === 'function'
        ? true

        // otherwise, if an argument was explicitly defined, that will determine
        // if the source is a function expression
        : typeof isFunctionExpression === 'boolean'
            ? isFunctionExpression

            // Otherwise we try to auto detect
            : autoDetectFunctionExpression(source)

    return {
        source,
        code: codify(isFunctionExpression, source),
        isFunctionExpression
    }

}
