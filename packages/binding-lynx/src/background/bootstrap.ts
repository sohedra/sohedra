import "../shared/before-svelte.ts";
import { loadLazyBundles } from "./lazy-bundle.ts";
import type { BackgroundBundler, LazyBundlesTimers } from "./lazy-bundle.ts";
import type { BackgroundLynx } from "./lynx/lynx.ts";
import { listenForPage } from "./page/current-page.ts";

declare const lynx: BackgroundLynx;
declare const setTimeout: LazyBundlesTimers["setTimeout"];
declare const clearTimeout: LazyBundlesTimers["clearTimeout"];
declare const __webpack_require__: BackgroundBundler;

/** The bundler's `output.chunkLoadTimeout`, which the build puts here. */
declare const SOHEDRA_CHUNK_LOAD_TIMEOUT: number;

listenForPage(lynx);
loadLazyBundles(
	lynx,
	__webpack_require__,
	{ setTimeout, clearTimeout },
	SOHEDRA_CHUNK_LOAD_TIMEOUT,
);
