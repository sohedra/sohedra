import type { BundleInfo } from "../shared/lynx/lynx.ts";
import { TAKE_BUNDLE_METHOD } from "../shared/messages/messages.ts";
import type { TakeBundleParams } from "../shared/messages/messages.ts";
import type { BackgroundLynx } from "./lynx/lynx.ts";

/** The bundler's runtime on the background, which has the last three once the app has an `import()`. */
export interface BackgroundBundler {
	/** The address the app's files are under. */
	readonly p: string;
	/** The file of each chunk that is a lazy bundle (`LynxAsyncChunksRuntimeModule`). */
	readonly lynx_aci?: Readonly<Record<string, string>>;
	/** Makes the modules of a chunk ones the app can import. */
	readonly C?: (chunk: unknown) => void;
	/** What an `import()` calls for its chunk: `require` adds a promise while it is loading. */
	readonly f?: { require: (chunk: string, promises: Promise<unknown>[]) => void };
}

export type LazyBundlesLynx = Pick<BackgroundLynx, "fetchBundle" | "getNativeApp" | "loadScript">;

/** The two timer functions of the background's globals. */
export interface LazyBundlesTimers {
	setTimeout(callback: () => void, delay: number): number;
	clearTimeout(timer: number): void;
}

/** Has each `import()` of the app load its lazy bundle, and load it again after a failure. */
export function loadLazyBundles(
	lynx: LazyBundlesLynx & Pick<BackgroundLynx, "getApp" | "loadLazyBundle">,
	bundler: BackgroundBundler,
	globals: LazyBundlesTimers,
	timeout: number,
): void {
	const bundles = new LazyBundles(lynx, globals, timeout);
	const pageAddress = lynx.getApp().params.srcName ?? "";
	const load = (address: string): Promise<unknown> => {
		return bundles.load(fullAddress(address, pageAddress));
	};
	lynx.loadLazyBundle = load;

	const { C: install, f: loaders } = bundler;
	if (install === undefined || loaders === undefined) return;
	// Lynx's chunk loader gives a load that failed to every later `import()` of the chunk.
	// @workaround failed-load-kept kind=lynx-bug delete-when="Lynx's chunk loader loads a chunk again after a failure"
	const loadAsLynx = loaders.require;
	loaders.require = (chunk, promises) => {
		const file = bundler.lynx_aci?.[chunk];
		if (file === undefined) {
			loadAsLynx(chunk, promises);
		} else {
			promises.push(load(bundler.p + file).then(install));
		}
	};
}

/** The lazy bundles of a view. They stay over the page's reloads, as Lynx keeps them. */
export class LazyBundles {
	private readonly lynx: LazyBundlesLynx;
	private readonly globals: LazyBundlesTimers;
	/** How long a bundle may take to come, in milliseconds. */
	private readonly timeout: number;
	private readonly loads = new Map<string, Promise<unknown>>();

	constructor(lynx: LazyBundlesLynx, globals: LazyBundlesTimers, timeout: number) {
		this.lynx = lynx;
		this.globals = globals;
		this.timeout = timeout;
	}

	/**
	 * Gives the background's chunk of the bundle at `address`, once the main thread has its own. A
	 * bundle that failed is loaded again.
	 */
	load(address: string): Promise<unknown> {
		const started = this.loads.get(address);
		if (started !== undefined) return started;
		const load = this.fetch(address).then(({ url }) => this.take(url));
		this.loads.set(address, load);
		load.catch(() => this.loads.delete(address));
		return load;
	}

	/** Lynx may never answer for a bundle that isn't there. */
	private fetch(address: string): Promise<BundleInfo> {
		const { lynx, timeout } = this;
		const { setTimeout, clearTimeout } = this.globals;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				reject(new Error(`The lazy bundle ${address} didn't come in ${timeout / 1000} seconds.`));
			}, timeout);
			lynx.fetchBundle(address).then((bundle) => {
				clearTimeout(timer);
				if (bundle.code === 0) {
					resolve(bundle);
				} else {
					const reason = `code ${bundle.code} ${bundle.error_msg}`.trim();
					reject(new Error(`The lazy bundle ${address} didn't load: ${reason}.`));
				}
			});
		});
	}

	/**
	 * Runs the bundle's background script, and has the main thread take the rest before the app gets
	 * to show what is in it.
	 */
	private take(url: string): Promise<unknown> {
		const { lynx } = this;
		const chunk = lynx.loadScript("background", { bundleName: url });
		const params: TakeBundleParams = { url };
		return new Promise((resolve) => {
			lynx.getNativeApp().callLepusMethod(TAKE_BUNDLE_METHOD, params, () => resolve(chunk));
		});
	}
}

const ORIGIN = /^[a-z][a-z\d+.-]*:(?:\/\/[^/?#]*)?/i;

/** `address` with what it lacks taken from the page's own, as a browser reads a link. */
export function fullAddress(address: string, pageAddress: string): string {
	if (ORIGIN.test(address)) return address;
	if (address.startsWith("/")) return (ORIGIN.exec(pageAddress)?.[0] ?? "") + address;
	let folder = pageAddress.replace(/[?#].*$/, "").replace(/[^/]*$/, "");
	let rest = address;
	while (rest.startsWith("../")) {
		rest = rest.slice("../".length);
		folder = folder.replace(/[^/]+\/$/, "");
	}
	return folder + rest;
}
