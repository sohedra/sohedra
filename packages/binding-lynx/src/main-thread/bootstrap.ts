import "../shared/before-svelte.ts";
import { takeLazyBundles } from "./lazy-bundle.ts";
import type { MainThreadBundler } from "./lazy-bundle.ts";
import type { ElementFunctions } from "./lynx/element-functions.ts";
import type { MainThreadLynx } from "./lynx/lynx.ts";

declare const lynx: MainThreadLynx;
declare const __webpack_require__: MainThreadBundler;

// Boundary: the main thread's global object has Lynx's element functions.
takeLazyBundles(lynx, globalThis as unknown as Required<ElementFunctions>, __webpack_require__);
