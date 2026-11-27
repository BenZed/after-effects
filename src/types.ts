export type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json }

export type JsonFunc<A extends Json[], R extends Json | void> = (...args: A) => R

interface ScriptOptions {
    /** Include ExtendScript polyfills for selected newer JavaScript APIs. */
    readonly polyfills?: boolean

    /** Directory to search for an After Effects installation. */
    readonly installDir?: string
}

export interface ExecuteOptions<A extends Json[], R extends Json | void, S extends boolean = boolean>
    extends ScriptOptions {
    readonly source: JsonFunc<A, R>
    readonly serializeResult?: S | undefined
    readonly renderEngine?: boolean

    /** Receive each captured console.log call when serialization is enabled. */
    readonly onLog?: (...args: Json[]) => void
}

export interface CreateScriptOptions extends ScriptOptions {
    readonly source: () => Json | undefined

    /** Absolute output path, or a path relative to the installation's Scripts folder. */
    readonly scriptPath: string
}

export interface ExecuteResult<R extends Json | void> {
    readonly result: R
    readonly logs: readonly (readonly Json[])[]
}

export interface ErrorJson {
    readonly message: string
    readonly stack: string
    readonly name: string
}

export interface AfterEffectsResults {
    error: ErrorJson | null
    logs: Json[][]
    result: unknown
}

export type Logger = NonNullable<ExecuteOptions<[], void>['onLog']>
