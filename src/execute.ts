import type {
    ExecuteResult,
    ExecuteConfig,

    Json,
    JsonFunc
} from './types.js'

import sendToAfterEffects, { sendToAfterEffectsAsync } from './send-to-after-effects.js'

/*** Helper ***/

function resolveExecuteConfig<A extends Json[], R extends Json | void>(
    input: JsonFunc<A, R> | ExecuteConfig<A, R>
): ExecuteConfig<A, R> {

    const config: ExecuteConfig<A, R> = typeof input === 'function'
        ? {
            source: input,
            serializeResult: true
        }

        : input

    return config
}

/*** Main ***/

type ExecuteInput<A extends Json[], R extends Json | void> =
    JsonFunc<A, R> | ExecuteConfig<A, R>

type SerializedInput<A extends Json[], R extends Json | void> =
    JsonFunc<A, R> | ExecuteConfig<A, R, true>

type UnserializedInput<A extends Json[], R extends Json | void> =
    ExecuteConfig<A, R, false> & { readonly serializeResult: false }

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

    const { renderEngine = false, ...commandConfig } = resolveExecuteConfig(input)

    return sendToAfterEffects(commandConfig, args, renderEngine)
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

    const { renderEngine = false, ...commandConfig } = resolveExecuteConfig(input)

    return sendToAfterEffectsAsync(commandConfig, args, renderEngine)
}

/*** Exports ***/

export default executeSync

export {
    execute,
    executeSync
}
