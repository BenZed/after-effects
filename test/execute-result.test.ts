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
    const result = (
        _script: string,
        _appPath: string,
        resultPath: string | null,
        onLog?: (message: string) => void
    ) => {
        if (resultPath === null)
            return null

        onLog?.('Rendered')
        return { error: null, logs: [['Rendered']], result: null }
    }

    return { launchMac: async (...args: Parameters<typeof result>) => result(...args), launchMacSync: result }
})

describe('execution results', () => {
    it('returns undefined when result serialization is disabled', async () => {
        const config = { source: () => null, serializeResult: false } as const

        expect(executeSync(config)).toBeUndefined()
        await expect(execute(config)).resolves.toBeUndefined()
    })

    it('preserves a serialized null result', async () => {
        expect(executeSync(() => null)).toEqual({ result: null, logs: [['Rendered']] })
        await expect(execute(() => null)).resolves.toEqual({ result: null, logs: [['Rendered']] })
    })

    it('forwards captured logs only to the supplied callback', async () => {
        const onLog = vi.fn()
        const config = { source: () => null, onLog }
        const result = await execute(config)

        expect(onLog).toHaveBeenCalledExactlyOnceWith('Rendered')
        expect(result.logs).toEqual([['Rendered']])
    })
})
