import type { ElementFunctions } from "../common/lynx/mts/element-functions.mts.ts";
import type { MainThreadLynx } from "../common/lynx/mts/lynx.mts.ts";
import { TAKE_BUNDLE_METHOD } from "../common/protocol/to-main-thread.ts";
import type { TakeBundleParams } from "../common/protocol/to-main-thread.ts";

/** The bundler's runtime on the main thread, which has `C` once the app has an `import()`. */
export interface MainThreadBundler {
	/** Runs the module `id`. */
	(id: string): unknown;
	/** Makes the modules of a chunk ones the app can import. */
	readonly C?: (chunk: LazyChunk) => void;
}

interface LazyChunk {
	readonly modules: Readonly<Record<string, unknown>>;
}

/** What the main-thread script of a lazy bundle comes to: the build wraps it in a function. */
type LazyScript = () => LazyChunk | undefined;

/** How long to wait for a bundle the background has, in seconds: Lynx has it too. */
const WAIT = 5;

/**
 * Takes each lazy bundle the background has loaded: its styles, and its main-thread functions, which
 * its modules define as they run. An `import()` of the first frame stays unsettled.
 */
export function takeLazyBundles(
	lynx: Pick<MainThreadLynx, "fetchBundle" | "loadLazyBundle" | "loadScript" | "reportError">,
	globals: Required<Pick<ElementFunctions, "__AdoptStyleSheet" | "__LoadStyleSheet">>,
	bundler: MainThreadBundler,
): void {
	lynx.loadLazyBundle = () => new Promise(() => {});

	const take = ({ url }: TakeBundleParams): void => {
		try {
			const bundle = lynx.fetchBundle(url).wait(WAIT);
			if (bundle.code !== 0) throw new Error(`The main thread has no lazy bundle ${url}.`);
			const styles = globals.__LoadStyleSheet("CSS", url);
			if (styles !== null) {
				globals.__AdoptStyleSheet(styles);
			}
			// Boundary: the build wraps the script. Lynx's plugin writes one that returns nothing for a
			// bundle with no main-thread script.
			const run = lynx.loadScript("main-thread", { bundleName: url }) as LazyScript;
			const chunk = run();
			if (chunk === undefined) return;
			bundler.C?.(chunk);
			for (const id of Object.keys(chunk.modules)) {
				bundler(id);
			}
		} catch (error) {
			lynx.reportError(error instanceof Error ? error : String(error));
		}
	};
	Object.assign(globals, { [TAKE_BUNDLE_METHOD]: take });
}
