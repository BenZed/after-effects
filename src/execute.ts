import type {
    ExecuteResult,
    ExecuteOptions,

    Json,
    JsonFunc
} from './types.js'

import sendToAfterEffects, { sendToAfterEffectsAsync } from './send-to-after-effects.js'

/*** Helper ***/

function resolveExecuteOptions<A extends Json[], R extends Json | void>(
    input: JsonFunc<A, R> | ExecuteOptions<A, R>
): ExecuteOptions<A, R> {

    const config: ExecuteOptions<A, R> = typeof input === 'function'
        ? {
            source: input,
            serializeResult: true
        }

        : input

    return config
}

/*** Main ***/

type ExecuteInput<A extends Json[], R extends Json | void> =
    JsonFunc<A, R> | ExecuteOptions<A, R>

type SerializedInput<A extends Json[], R extends Json | void> =
    JsonFunc<A, R> | ExecuteOptions<A, R, true>

type UnserializedInput<A extends Json[], R extends Json | void> =
    ExecuteOptions<A, R, false> & { readonly serializeResult: false }

function executeSync<A extends Json[], R extends Json | void>(
    input: SerializedInput<A, R>,
    ...args: A
): ExecuteResult<R>
function executeSync<A extends Json[], R extends Json | void>(
    input: UnserializedInput<A, R>,
    ...args: A
): undefined
function executeSync<A extends Json[], R extends Json | void>(
    input: ExecuteInput<A, R>,
    ...args: A
): ExecuteResult<R> | undefined
function executeSync<A extends Json[], R extends Json | void>(
    input: ExecuteInput<A, R>,
    ...args: A
): ExecuteResult<R> | undefined {

    return sendToAfterEffects(resolveExecuteOptions(input), args)
}

function execute<A extends Json[], R extends Json | void>(
    input: SerializedInput<A, R>,
    ...args: A
): Promise<ExecuteResult<R>>
function execute<A extends Json[], R extends Json | void>(
    input: UnserializedInput<A, R>,
    ...args: A
): Promise<undefined>
function execute<A extends Json[], R extends Json | void>(
    input: ExecuteInput<A, R>,
    ...args: A
): Promise<ExecuteResult<R> | undefined>
async function execute<A extends Json[], R extends Json | void>(
    input: ExecuteInput<A, R>,
    ...args: A
): Promise<ExecuteResult<R> | undefined> {

    return sendToAfterEffectsAsync(resolveExecuteOptions(input), args)
}

/*** Exports ***/

export {
    execute,
    executeSync
}
