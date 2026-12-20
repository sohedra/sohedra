import type { ElementFunctions } from "./common/lynx/mts/element-functions.mts.ts";
import { takeLazyBundles } from "./page/lazy-bundles.mts.ts";
import type { MainThreadBundler } from "./page/lazy-bundles.mts.ts";

declare const __webpack_require__: MainThreadBundler;

// Boundary: the main thread's global object has Lynx's element functions.
takeLazyBundles(lynx, globalThis as unknown as Required<ElementFunctions>, __webpack_require__);
