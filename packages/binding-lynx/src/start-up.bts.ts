import { loadLazyBundles } from "./page/lazy-bundles.bts.ts";
import type { BackgroundBundler } from "./page/lazy-bundles.bts.ts";
import { listenForPage } from "./page/page.bts.ts";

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
