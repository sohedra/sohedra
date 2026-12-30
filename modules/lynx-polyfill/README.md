# @sohedra/lynx-polyfill

Web APIs and modern JavaScript for [Lynx](https://lynxjs.org) apps.

Lynx's JavaScript engine, PrimJS, is missing a lot of what web code expects: a `URL` that parses,
`TextEncoder`, streams, a standard `fetch`, `AbortSignal.timeout`, `Array.prototype.at`. This
package adds them on both of Lynx's threads, and the language features go up to ES2025. Your code
and the libraries you install can then use them as they would in a browser.

A fill is only installed where the global is missing or behaves wrong. Anything that already works
stays as it is. On an iOS app whose background thread runs on JavaScriptCore, most fills aren't
needed and don't install.

## Use

Import the package on the first line of your app's entry, before anything that needs it:

```ts
import "@sohedra/lynx-polyfill";
```

That installs the baseline on each thread. To install less, import only the fills you use. Each one
brings what it depends on:

```ts
import "@sohedra/lynx-polyfill/url";
import "@sohedra/lynx-polyfill/fetch";
```

You can import any fill in a module that both threads load. A fill that only works on the background
thread does nothing on the main thread. The exception is `/fetch`, which installs a `fetch` that
throws there.

### Without Sohedra's build

The package doesn't depend on a framework, but your build must resolve the main thread's imports
with the `worker` export condition. Sohedra's build does this for you. Without it, the main thread
loads the background's fills. ReactLynx needs this too, and we haven't tested the package with it.

### Names to read from `globalThis`

On the background thread, Lynx wraps your code in a function with its own `self`, `navigator`,
`fetch` and `Promise`. Those hide the globals this package installs, in Sohedra apps too:

- `self` and `navigator` are `undefined`. Use `globalThis.self` and `globalThis.navigator`.
- `fetch` is Lynx's own. Use `globalThis.fetch` to get this package's.
- `Promise` is Lynx's own. Use `globalThis.Promise` to get the engine's. `/language` adds `any`,
  `allSettled`, `withResolvers`, `try` and a working `finally` to Lynx's, but it has no
  `Symbol.species`, and a subclass's `then` returns the base `Promise`.

## What each import fills

| Import              | Fills                                                                                                                                                                                                                                                                                                                            | Threads                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `.` (the baseline)  | Everything below except the experimental and the large language fills. Also `queueMicrotask`, `self`, `navigator` (`userAgent`: `Lynx/4.2 (Android)`), the timers on the global object and `console.trace`/`assert`                                                                                                              | both                                                                                                                             |
| `/language`         | What PrimJS lacks or gets wrong in the language through ES2025, such as `at`, `findLast`, `toSorted`, `Object.hasOwn`, `Object.groupBy`, `replaceAll`, `isWellFormed`, `Error` `cause`, `RegExp.escape`, the `Promise` statics, and fixes to `Object.getOwnPropertyDescriptor`, `Reflect.apply`, `matchAll` and `BigInt.asUintN` | both; on the background also lynx-core's `Promise`                                                                               |
| `/events`           | `Event`, `EventTarget`, `CustomEvent`, `DOMException`, and the global object as an `EventTarget`: `ErrorEvent`, `PromiseRejectionEvent`, `reportError`, `addEventListener`, `onerror`                                                                                                                                            | both                                                                                                                             |
| `/abort`            | `AbortController`, `AbortSignal` with `timeout`, `any`, `abort`, `throwIfAborted`                                                                                                                                                                                                                                                | both                                                                                                                             |
| `/base64`           | `atob`, `btoa`                                                                                                                                                                                                                                                                                                                   | both                                                                                                                             |
| `/structured-clone` | `structuredClone`, with `DataCloneError`                                                                                                                                                                                                                                                                                         | both                                                                                                                             |
| `/encoding`         | `TextEncoder`, `TextDecoder` (UTF-8)                                                                                                                                                                                                                                                                                             | both                                                                                                                             |
| `/url`              | `URL`, `URLSearchParams`                                                                                                                                                                                                                                                                                                         | both                                                                                                                             |
| `/performance`      | `performance`, `Performance`, User Timing's marks and measures                                                                                                                                                                                                                                                                   | both                                                                                                                             |
| `/streams`          | `ReadableStream` (with BYOB readers, `from` and async iteration), `WritableStream`, `TransformStream`, their readers, controllers and queuing strategies, `TextEncoderStream`, `TextDecoderStream`                                                                                                                               | background                                                                                                                       |
| `/fetch`            | `fetch`, `Headers`, `Request`, `Response`, `Blob`, `File`, `FormData`                                                                                                                                                                                                                                                            | background; the main thread gets `Headers`, `Request`, `Response`, `TextEncoder`, `TextDecoder`, `URL` and a `fetch` that throws |
| `/event-source`     | `EventSource` (experimental)                                                                                                                                                                                                                                                                                                     | background                                                                                                                       |
| `/compression`      | `CompressionStream`, `DecompressionStream`: gzip, deflate, deflate-raw (experimental)                                                                                                                                                                                                                                            | background                                                                                                                       |
| `/url-pattern`      | `URLPattern` (experimental)                                                                                                                                                                                                                                                                                                      | both                                                                                                                             |
| `/messaging`        | `MessageChannel`, `MessagePort`, `MessageEvent`, within one thread (experimental)                                                                                                                                                                                                                                                | both                                                                                                                             |
| `/iterator-helpers` | ES2025's `Iterator` and its helpers (`map`, `filter`, `take`, `drop`, `flatMap`, `reduce`, `toArray`…)                                                                                                                                                                                                                           | both                                                                                                                             |
| `/set-methods`      | ES2025's `Set` methods (`union`, `intersection`, `difference`…)                                                                                                                                                                                                                                                                  | both                                                                                                                             |
| `/float16`          | `Math.f16round`, `DataView`'s `getFloat16` and `setFloat16`                                                                                                                                                                                                                                                                      | both                                                                                                                             |
| `/normalize`        | `String.prototype.normalize`                                                                                                                                                                                                                                                                                                     | both                                                                                                                             |

The large language fills (`/iterator-helpers`, `/set-methods`, `/float16`, `/normalize`) aren't in
the baseline because of their size. Import them when your code or a library needs them.

The baseline adds about 70 KB gzip (228 KB minified) on the background and about 52 KB gzip (152 KB
minified) on the main thread. Most globals load their fill the first time you read them.

You can still replace any filled global with your own.

## Types

Each import also adds the types of the globals it installs. After
`import "@sohedra/lynx-polyfill/url"`, `URL` and `URLSearchParams` type-check. Without it, using
them is a type error.

You don't need `"DOM"` in your tsconfig's `lib`. Types for language features, such as `toSorted`,
still come from `lib`.

The types describe the full standard, so they can include things a fill leaves out. Those are listed
under [Known limits](#known-limits). An import may also let you use a related name as a type only:
after `import "@sohedra/lynx-polyfill/abort"`, `let url: URL` type-checks and `new URL(…)` does not.

If your project also includes the DOM's or Node's types (`@types/node`), keep `skipLibCheck` on, as
Sohedra's base tsconfig does. Otherwise TypeScript reports duplicate declarations. With Node's
types, timers return `NodeJS.Timeout` instead of a number.

## Errors

When an event listener or a `queueMicrotask` callback throws, or you call `reportError`, the package
fires an `error` event on the global object, as a browser does. The event is an `ErrorEvent` with
the thrown value as its `error`. Call `preventDefault()` on it to handle the error yourself.
Otherwise it goes to `lynx.reportError` and shows in LogBox.

There is no `onunhandledrejection` or `onrejectionhandled`, because Lynx doesn't tell JavaScript
about unhandled rejections. On the background thread, they go to the host app instead.

## Experimental fills

`EventSource`, `CompressionStream`, `DecompressionStream`, `URLPattern` and the `MessageChannel`
family are experimental. They may change in any minor release, and they don't pass all of their web
platform tests on PrimJS yet. In a development build, LogBox warns the first time you use each one.

## Streaming a response's body

By default, Lynx reads the whole response before `response.body` gives you its first chunk. To get
chunks as they arrive, for example to show download progress, print an AI model's tokens or receive
`EventSource` events, turn on `enableFetchAPIStandardStreaming` in the page config. In a Sohedra
app, add `pluginLynxConfig` from `@lynx-js/config-rsbuild-plugin` after Sohedra's plugin:

```ts
plugins: [pluginSvelteLynx(), pluginLynxConfig({ enableFetchAPIStandardStreaming: true })],
```

It's off by default because it also changes Lynx's own `fetch`: if you don't use this package's
`/fetch`, calling `clone()` on a streamed response throws.

On iOS, a streamed `text/plain` response is held back until 512 bytes have arrived or the body ends.
AI SDK text streams are `text/plain`. To stream from the first byte, have your server send
`X-Content-Type-Options: nosniff` or another content type, such as `text/event-stream` or
`application/octet-stream`.

## What no fill gives

| Global or feature                                                                         | What to do instead                                                                                                                                                                           |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `crypto`                                                                                  | For hashes, use a plain JavaScript library such as `@noble/hashes`. Lynx has no secure random numbers in JavaScript, so make keys and tokens on a server or in a native module.              |
| `Intl`, and the locale methods (`toLocaleString`, `toLocaleDateString`, `localeCompare`…) | Use a plain JavaScript library such as date-fns or dayjs. The locale methods give fixed English output.                                                                                      |
| `WebAssembly`                                                                             | Run that code on a server, or port it to JavaScript or a native module.                                                                                                                      |
| `WebSocket`                                                                               | Use a native module in the host app that provides a socket, or have your server send events and read them with `/event-source`.                                                              |
| `matchMedia`                                                                              | Read the global `SystemInfo` (`pixelWidth`, `pixelHeight`, `pixelRatio`).                                                                                                                    |
| `localStorage`                                                                            | Use a native storage module in the host app.                                                                                                                                                 |
| `fetch` on the main thread                                                                | Call it on the background, in an effect or an event handler, or hand the call over from a main-thread function.                                                                              |
| `Float16Array`                                                                            | Use `Math.f16round` with a `Uint16Array` and `DataView`'s float16 methods.                                                                                                                   |
| Resizable `ArrayBuffer`, `transfer` and `detached`, `Atomics`, symbols as `WeakMap` keys  | None. These need support in the engine.                                                                                                                                                      |
| RegExp's `v` and `d` flags, modifiers (`(?i:…)`) and duplicate named groups               | PrimJS rejects them. Sohedra's build converts modifiers and duplicate named groups in regular expression literals. It doesn't convert the `v` and `d` flags, or anything in a `RegExp` call. |
| `\-` in a character class of a `/u` RegExp                                                | PrimJS rejects it. Write `\x2d`. Sohedra's build does this for you in literals.                                                                                                              |

## Known limits

### Web APIs

- **`fetch`**: the native module follows redirects, so `redirected` is always `false` and `redirect`
  does nothing. CORS, credentials, cache and `keepalive` options have no effect. An upload is read
  whole before it's sent. A response arrives whole too, unless you
  [turn on streaming](#streaming-a-responses-body).
- **Events**: for an event on the global object, `target` isn't `globalThis` itself. `ErrorEvent`
  has no `filename`, `lineno` or `colno`. `timeStamp` counts from the Unix epoch.
- **`performance`**: times are whole milliseconds from `Date.now()`, and never go back. There is no
  `PerformanceObserver`.
- **`structuredClone`**: `transfer` isn't supported. Very deeply nested values fail with a
  `DataCloneError`. Holes in an array become `undefined` elements, so
  `1 in structuredClone([1, , 3])` is `true`.
- **`TextEncoder` and `TextDecoder`**: UTF-8 only. Any other label throws a `RangeError`.
- **`FormData`**: you can't create one from a form element.
- **`EventSource`**: URLs must be absolute.
- **`MessageChannel`**: works within one thread. To talk to the other thread, use your framework's
  calls.
- **`DecompressionStream`**: each stream is limited to 64 MiB of output, including the gzip header,
  and errors with a `RangeError` past that. A gzip header longer than 64 KiB is refused with a
  `TypeError`.
- **`URLPattern`**: `\p{…}` in a pattern fails at run time. With `ignoreCase: true`, a few Unicode
  characters don't match their other case forms, such as `ΐ` (U+0390) and `ΐ` (U+1FD3), or `ﬅ`
  (U+FB05) and `ﬆ` (U+FB06).
- **`queueMicrotask` on the background**: callbacks run after the turn's promise reactions and
  `await` continuations, not in order with them.
- **Pages in a `LynxGroup`**: they share one background thread environment, so the first page's
  fills serve them all.

### Language features

- **`\p{…}` in regular expressions**: fails in one built at run time, such as
  `new RegExp("\\p{L}", "u")`. Sohedra's build converts the ones written in your code.
- **`String.prototype.normalize`**: uses Unicode 8.0 data.

These are PrimJS bugs that the package doesn't fix:

- **`JSON.parse`** cuts a string at an escaped `\u0000` and rejects an escaped lone surrogate
  (`"\ud800"`).
- **`JSON.stringify`** gives `"0"` for a number of magnitude `1e-15` or less and doesn't throw on a
  `BigInt`. Setters on `Array.prototype` can change its output.
- **`Object.assign`** copies a property even if a getter on the source made it non-enumerable during
  the same copy. The standard skips it.
- **A `Proxy`'s `ownKeys`**: integer keys move to the front. With
  `ownKeys() { return ["b", "1", "a"]; }`, `Reflect.ownKeys(proxy)` gives `["1", "b", "a"]`.
  `Object.keys`, `for…in`, spread, `Object.assign` and `JSON.stringify` follow the same order.

## Tested

The fills have unit tests in Node. They also run the web platform tests and test262 on PrimJS, on
both threads, with the oldest and the newest Lynx version the package supports. To run those, use
`pnpm -F @sohedra/lynx-polyfill test:primjs`. Every import is also tested on JavaScriptCore.

## License

Apache-2.0. The bundled npm packages and the TypeScript declarations the types are based on keep
their own licenses, listed in `NOTICE`.
