
import execute from './execute.js'

// Exports

export default execute

export type * from './types.js'
export * from './execute.js'
export * from './create-script.js'

export {
    AfterEffectsMissingError,
    AfterEffectsScriptError,
    NoResultError
} from './api/common.js'
