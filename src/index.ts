export { execute, executeSync } from './execute.js'
export { createScript, createScriptSync } from './create-script.js'

export type { CreateScriptOptions, ExecuteOptions, ExecuteResult, Json, JsonFunc } from './types.js'

export {
    AfterEffectsMissingError,
    AfterEffectsScriptError,
    NoResultError
} from './api/common.js'
