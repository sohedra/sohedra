// A page's background script, built for production and run on threads shaped like a device's
// (device-threads.ts), where Lynx's runtime wrapper names lynx-core's own `Promise` in the script
// and `lynx.queueMicrotask` runs after the engine's promise jobs. The page's code, a package's in
// its `node_modules` and the binding's queue must all see the engine's `Promise`, which `async`
// functions return, and run their microtasks in the order Node runs the same code.

import vm from "node:vm";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { microtaskOrder, promiseFacts } from "../fixtures/build/apps/promise/probes.ts";
import { buildApp, cleanBuild, scriptsOf } from "./build-app.ts";
import type { AppBuild } from "./build-app.ts";
import { startDevicePage } from "./device-threads.ts";
import type { DevicePage } from "./device-threads.ts";

let build: AppBuild;

beforeAll(async () => {
	build = await buildApp("promise", { packages: ["promise-lib"] });
}, 180_000);
afterAll(() => cleanBuild(build));

/** What the page's background recorded, by name, as plain data. */
type Records = Map<string, unknown[]>;

/** A started page: what its background recorded, and how to end it once it has settled. */
interface PromisePage {
	device: DevicePage;
	records: Records;
	end(): Promise<void>;
}

/**
 * Starts the page, and answers once its background has recorded its order. Until it ends, a
 * rejection nobody handled in the background's realm goes to Lynx, which reports it as a device's
 * engine does: Node would hand it to the test runner as its own.
 */
async function startPromisePage(): Promise<PromisePage> {
	const records: Records = new Map();
	let ordered!: () => void;
	const order = new Promise<void>((resolve) => (ordered = resolve));
	const record = (name: string, value: unknown) => {
		records.set(name, [...(records.get(name) ?? []), JSON.parse(JSON.stringify(value))]);
		if (name === "order") ordered();
	};
	let device: DevicePage | undefined;
	const others = process.listeners("unhandledRejection");
	const toLynx = (reason: unknown, promise: Promise<unknown>) => {
		const engine = device && (vm.runInContext("Promise", device.background) as PromiseConstructor);
		if (engine && promise instanceof engine) device!.page.errors.push(reason);
		else for (const other of others) other(reason, promise);
	};
	process.removeAllListeners("unhandledRejection");
	process.on("unhandledRejection", toLynx);
	const end = async () => {
		try {
			await device?.page.settle();
		} finally {
			device?.page.dispose();
			process.off("unhandledRejection", toLynx);
			for (const other of others) process.on("unhandledRejection", other);
		}
	};
	try {
		device = startDevicePage(scriptsOf(build), { globals: { record } });
		await order;
	} catch (error) {
		await end();
		throw error;
	}
	return { device, records, end };
}

/** The first line of each error's message. */
const firstLines = (errors: unknown[]): string[] =>
	errors.map((error) => String((error as Error).message ?? error).split("\n")[0]!);

describe("a page's background script, on threads shaped like a device's", () => {
	it("builds", () => {
		expect(build.error + build.messages).toBe("");
		expect(build.ok).toBe(true);
	});

	it("names the engine's Promise in the page's code and in a package's: an async function's result is one, with its tag", async () => {
		const { records, end } = await startPromisePage();
		try {
			const node = promiseFacts();
			expect(node).toEqual({ asyncResultIsPromise: true, tag: "[object Promise]" });
			expect(records.get("app")).toEqual([node]);
			expect(records.get("library")).toEqual([node]);
		} finally {
			await end();
		}
	});

	it("runs queueMicrotask callbacks, promise reactions and await continuations in Node's order", async () => {
		const node = await new Promise<string[]>((resolve) => microtaskOrder(resolve));
		const { records, end } = await startPromisePage();
		try {
			expect(records.get("order")).toEqual([node]);
		} finally {
			await end();
		}
	});

	it("reports what a queued callback throws into Lynx and to onError, and leaves a rejection nobody handled to Lynx", async () => {
		const { device, records, end } = await startPromisePage();
		try {
			await device.page.settle();
			expect(firstLines(device.page.errors).toSorted()).toEqual([
				"A queued callback threw.",
				"Nobody handled this rejection.",
			]);
			expect(records.get("heard")).toEqual(["A queued callback threw."]);
		} finally {
			await end();
		}
	});
});
