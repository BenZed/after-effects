# after-effects

Run Adobe After Effects scripts from Node.js. Read the open project, automate edits, or generate a `.jsx` file to run later. The package transpiles JavaScript for After Effects’ ExtendScript engine by default.

The Node.js package publishes native ES modules.

## Get started

To try the API refactor, build it from source with Node.js 22 or 24.

```sh
git clone --branch machine/api-refactor https://github.com/BenZed/after-effects.git
cd after-effects
npm ci
npm run build
```

To execute scripts, run Node.js on the Mac or Windows machine where After Effects is installed. In After Effects, enable **Allow Scripts to Write Files and Access Network** under **Scripting & Expressions** (under **General** in older versions). Node.js uses a temporary file to read back results and logs.

Save this as `check-project.mjs` in the checkout and run `node check-project.mjs`.

```js
import { executeSync } from 'after-effects'

const { result } = executeSync(() => {
    const project = app.project

    return {
        name: project.file ? project.file.name : null,
        itemCount: project.numItems
    }
})

console.log(result)
```

## Pass data to a script

The function runs inside After Effects, where it can use scripting globals like `app` and `CompItem`. Pass values from Node.js as arguments because variables from the surrounding Node.js scope don’t travel with the function. Use JSON-compatible arguments and return values. Omit an optional trailing argument to use its default. Explicit `undefined` and non-finite numbers are rejected in arguments. For Adobe objects, return the properties you need.

```js
import { executeSync } from 'after-effects'

const { result } = executeSync((query) => {
    const matches = []

    for (let i = 1; i <= app.project.numItems; i++) {
        const item = app.project.item(i)

        if (item instanceof CompItem && item.name.indexOf(query) !== -1) {
            console.log('Found', item.name)
            matches.push(item.name)
        }
    }

    return matches
}, 'Title')

console.log(result)
```

`executeSync` blocks Node.js. Use `await execute(source, ...args)` when you want a promise. Both return an object with `result` and `logs` by default. Each entry in `logs` contains the arguments from one `console.log` call, and you can pass `onLog` to forward them to a Node.js logger.

## Execution options

Pass a function or an options object as the first argument to `execute` or `executeSync`. Script arguments follow it.

| Option | Default | What it does |
| --- | --- | --- |
| `source` | Required | Function to run inside After Effects. |
| `installDir` | Standard Adobe installation directory | Directory to search for After Effects. Point it at a specific installation directory to select a version. |
| `serializeResult` | `true` | Return the result and logs to Node.js and surface script errors. With `false`, the call returns `undefined` after the launcher completes. |
| `polyfills` | `false` | Add selected newer APIs such as `JSON`, `Object.assign`, and `Array.prototype.find`. |
| `onLog` | — | Callback for each captured log call when serialization is enabled. |
| `renderEngine` | `false` | Request render-engine startup when launching After Effects. |

Transpilation handles syntax such as arrow functions and `const`. The optional shim supplies selected library methods. Keep functions synchronous and avoid APIs such as `Promise`, `Map`, and `Set` in ExtendScript.

With result serialization enabled, a script that throws surfaces as `AfterEffectsScriptError`. `AfterEffectsMissingError` means discovery couldn’t locate the application. `NoResultError` means Node.js couldn’t read a usable result. Check the scripting preference and temporary-directory permissions if that happens.

## Write a JSX file

Use `createScript` or `createScriptSync` to write a file for later use and get back its absolute path. The async method waits for the file write. The script callback itself must run synchronously in ExtendScript.

```js
import path from 'node:path'
import { createScriptSync } from 'after-effects'

createScriptSync({
    source: () => alert(app.project.numItems + ' project items'),
    scriptPath: path.resolve('count-items.jsx')
})
```

An absolute path works without an After Effects installation. A relative path is resolved under the installed application’s `Scripts` directory. The destination directory must already exist and be writable. To run a script when After Effects launches, save it under `Scripts/Startup` using a relative path such as `Startup/count-items.jsx`. Generated files run inside After Effects without a Node.js result round trip.

For the objects and methods available inside scripts, see the [After Effects Scripting Guide](https://ae-scripting.docsforadobe.dev/)

## Development

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

CI runs these checks on Linux, macOS, and Windows with Node.js 22 and 24. The tests cover script generation and discovery without launching After Effects.
