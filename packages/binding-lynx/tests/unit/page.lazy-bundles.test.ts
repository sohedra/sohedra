import { setImmediate as laterTurn } from "node:timers/promises";

import { describe, expect, it } from "@rstest/core";

import { fullAddress, loadLazyBundles } from "../../src/background/lazy-bundle.ts";
import type { BackgroundBundler } from "../../src/background/lazy-bundle.ts";
import { takeLazyBundles } from "../../src/main-thread/lazy-bundle.ts";
import type { MainThreadBundler } from "../../src/main-thread/lazy-bundle.ts";
import type { BundleInfo } from "../../src/shared/lynx/lynx.ts";

const PAGE = "http://host/app/main.lynx.bundle?fullscreen=true";
const LAZY = "http://host/app/lazy-bundle/a.bundle";

/** An app with the chunk `a` in a lazy bundle, and Lynx's answers given by the test. */
function lazyApp() {
	const asked: string[] = [];
	const answers: ((bundle: BundleInfo) => void)[] = [];
	const taken: (() => void)[] = [];
	const installed: unknown[] = [];
	const others: string[] = [];
	const timers = new Map<number, () => void>();
	const loaders = { require: (chunk: string): unknown => others.push(chunk) };
	// Boundary: the loader uses only these of `lynx`.
	const lynx = {
		getApp: () => ({ params: { srcName: PAGE } }),
		fetchBundle(url: string) {
			asked.push(url);
			// oxlint-disable-next-line unicorn/no-thenable -- Lynx's answer has only a `then`
			return { then: (answer: (bundle: BundleInfo) => void) => answers.push(answer) };
		},
		loadScript: (_: string, bundle: { bundleName: string }) => `chunk of ${bundle.bundleName}`,
		getNativeApp: () => ({
			callLepusMethod: (_name: string, _params: unknown, done: () => void) => taken.push(done),
		}),
	} as unknown as Parameters<typeof loadLazyBundles>[0];
	const bundler = {
		p: "",
		lynx_aci: { a: "lazy-bundle/a.bundle" },
		C: (chunk: unknown) => installed.push(chunk),
		f: loaders,
	} as unknown as BackgroundBundler;
	const globals = {
		setTimeout: (callback: () => void, delay: number) => {
			timers.set(delay, callback);
			return delay;
		},
		clearTimeout: (timer: number) => {
			timers.delete(timer);
		},
	};
	loadLazyBundles(lynx, bundler, globals, 2000);
	const load = (chunk = "a"): Promise<unknown> | undefined => {
		const promises: Promise<unknown>[] = [];
		bundler.f?.require(chunk, promises);
		return promises[0];
	};
	const answer = (code = 0, error_msg = ""): void => {
		answers.shift()?.({ url: LAZY, code, error_msg });
	};
	return { asked, answer, installed, load, lynx, others, taken, timers };
}

describe("An import() on the background", () => {
	it("resolves once the main thread has the bundle", async () => {
		const { answer, asked, installed, load, taken, timers } = lazyApp();
		const steps: string[] = [];
		const loaded = load();
		void loaded?.then(() => steps.push("resolved"));
		expect(asked).toEqual([LAZY]);

		answer();
		await laterTurn();
		expect(timers.size).toBe(0);
		expect(taken).toHaveLength(1);
		expect(installed).toEqual([]);
		expect(steps).toEqual([]);

		taken[0]?.();
		await laterTurn();
		expect(installed).toEqual([`chunk of ${LAZY}`]);
		expect(steps).toEqual(["resolved"]);
	});

	it("loads a bundle once, however often it is asked for", async () => {
		const { answer, asked, load, taken } = lazyApp();
		void load();
		void load();
		answer();
		await laterTurn();
		taken[0]?.();
		await laterTurn();
		void load();
		expect(asked).toHaveLength(1);
	});

	it("rejects when Lynx says why, and can be tried again", async () => {
		const { answer, asked, load } = lazyApp();
		const first = load();
		answer(-1, "no host");
		await expect(first).rejects.toThrow(`The lazy bundle ${LAZY} didn't load: code -1 no host.`);

		void load();
		expect(asked).toHaveLength(2);
	});

	it("rejects when no answer comes in time, and can be tried again", async () => {
		const { asked, load, timers } = lazyApp();
		const first = load();
		timers.get(2000)?.();
		await expect(first).rejects.toThrow(`The lazy bundle ${LAZY} didn't come in 2 seconds.`);

		void load();
		expect(asked).toHaveLength(2);
	});

	it("gives Lynx's chunk loader the chunk, as when an edit brings the first import()", async () => {
		const { answer, installed, lynx, taken } = lazyApp();
		const loaded = lynx.loadLazyBundle?.("lazy-bundle/a.bundle");
		answer();
		await laterTurn();
		taken[0]?.();
		await expect(loaded).resolves.toBe(`chunk of ${LAZY}`);
		expect(installed).toEqual([]);
	});

	it("leaves other chunks to the bundler", () => {
		const { asked, load, others } = lazyApp();
		expect(load("b")).toBeUndefined();
		expect(others).toEqual(["b"]);
		expect(asked).toEqual([]);
	});
});

describe("The address of a lazy bundle", () => {
	it.each([
		["lazy/a.bundle", PAGE, "http://host/app/lazy/a.bundle"],
		["../lazy/a.bundle", "http://host/app/pages/one.bundle", "http://host/app/lazy/a.bundle"],
		["/lazy/a.bundle", PAGE, "http://host/lazy/a.bundle"],
		["https://cdn/a.bundle", PAGE, "https://cdn/a.bundle"],
		["lazy/a.bundle", "file://app/main.bundle", "file://app/lazy/a.bundle"],
		["lazy/a.bundle", "assets/app/main.bundle", "assets/app/lazy/a.bundle"],
		["lazy/a.bundle", "main.bundle?from=a/b", "lazy/a.bundle"],
	])("%s in %s is %s", (address, page, full) => {
		expect(fullAddress(address, page)).toBe(full);
	});
});

/** A main thread whose lazy bundle at `LAZY` gives `chunk`. */
function mainThread({
	code = 0,
	styles = "sheet",
	chunk,
}: {
	readonly code?: number;
	readonly styles?: string | null;
	readonly chunk?: { readonly modules: Readonly<Record<string, unknown>> };
}) {
	const steps: unknown[] = [];
	const reported: unknown[] = [];
	// Boundary: what takes the bundles uses only these of `lynx` and the globals.
	const lynx = {
		fetchBundle: (url: string) => ({ wait: () => ({ url, code, error_msg: "" }) }),
		loadScript: () => () => chunk,
		reportError: (error: unknown) => reported.push(error),
	} as unknown as Parameters<typeof takeLazyBundles>[0];
	const globals: Record<string, unknown> = {
		__LoadStyleSheet: () => styles,
		__AdoptStyleSheet: (sheet: unknown) => steps.push(sheet),
	};
	const bundler: MainThreadBundler = Object.assign((id: string) => steps.push(id), {
		C: () => steps.push("installed"),
	});
	takeLazyBundles(lynx, globals as unknown as Parameters<typeof takeLazyBundles>[1], bundler);
	const take = globals["sohedraLynxTakeBundle"] as (params: { readonly url: string }) => void;
	return { lynx, reported, steps, take: () => take({ url: LAZY }) };
}

describe("The main thread", () => {
	it("takes a bundle's styles, then runs its modules", () => {
		const { reported, steps, take } = mainThread({ chunk: { modules: { one: 1, two: 2 } } });
		take();
		expect(steps).toEqual(["sheet", "installed", "one", "two"]);
		expect(reported).toEqual([]);
	});

	it("takes a bundle without styles or a script of its own", () => {
		const { reported, steps, take } = mainThread({ styles: null });
		take();
		expect(steps).toEqual([]);
		expect(reported).toEqual([]);
	});

	it("reports a bundle it doesn't have", () => {
		const { reported, steps, take } = mainThread({ code: 1 });
		take();
		expect(steps).toEqual([]);
		expect(reported.map(String)).toEqual([`Error: The main thread has no lazy bundle ${LAZY}.`]);
	});

	it("never settles its own import()", async () => {
		const { lynx } = mainThread({});
		let isSettled = false;
		expect(lynx.loadLazyBundle).toBeDefined();
		void lynx.loadLazyBundle?.(LAZY).finally(() => {
			isSettled = true;
		});
		await laterTurn();
		expect(isSettled).toBe(false);
	});
});
