import { describe, expect, it, vi } from 'vitest'

import { execute, executeSync } from '../src/index.js'

vi.mock('node:os', async importOriginal => {
    const actual = await importOriginal<typeof import('node:os')>()
    return { ...actual, default: { ...actual.default, platform: () => 'darwin' } }
})

vi.mock('../src/api/common.js', async importOriginal => {
    const actual = await importOriginal<typeof import('../src/api/common.js')>()
    return {
        ...actual,
        findAfterEffects: async () => '/Applications/Adobe After Effects.app',
        findAfterEffectsSync: () => '/Applications/Adobe After Effects.app'
    }
})

vi.mock('../src/api/launch-mac.js', () => {
    const result = (_script: string, _appPath: string, resultPath: string | null) =>
        resultPath === null ? null : { error: null, logs: [], result: null }

    return { launchMac: async (...args: Parameters<typeof result>) => result(...args), launchMacSync: result }
})

describe('execution results', () => {
    it('returns undefined when result serialization is disabled', async () => {
        const config = { source: () => null, serializeResult: false } as const

        expect(executeSync(config)).toBeUndefined()
        await expect(execute(config)).resolves.toBeUndefined()
    })

    it('preserves a serialized null result', async () => {
        expect(executeSync(() => null)).toEqual({ result: null, logs: [] })
        await expect(execute(() => null)).resolves.toEqual({ result: null, logs: [] })
    })
})
