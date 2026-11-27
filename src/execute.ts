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

function executeSync<A extends Json[], R extends Json | void>(
    input: JsonFunc<A, R> | ExecuteConfig<A, R>,
    ...args: A
): ExecuteResult<R> | null {

    const { renderEngine = false, ...commandConfig } = resolveExecuteConfig(input)

    return sendToAfterEffects(commandConfig, args, renderEngine)
}

async function execute<A extends Json[], R extends Json | void>(
    source: JsonFunc<A, R> | ExecuteConfig<A, R>,
    ...args: A
): Promise<ExecuteResult<R> | null> {

    const { renderEngine = false, ...commandConfig } = resolveExecuteConfig(source)

    return sendToAfterEffectsAsync(commandConfig, args, renderEngine)
}

/*** Exports ***/

export default executeSync

export {
    execute,
    executeSync
}
