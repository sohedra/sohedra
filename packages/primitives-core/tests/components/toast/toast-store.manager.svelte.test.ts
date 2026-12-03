// The toast manager created outside components: each call is an event to the providers subscribed
// to it, and a promise call hands back the promise the provider tracks.
import { describe, expect, it } from "vitest";

import { createToastManager } from "../../../src/components/toast/toast-handle.js";
import type { ToastManagerEvent } from "../../../src/components/toast/toast-types.js";

function setup() {
	const manager = createToastManager();
	const events: ToastManagerEvent[] = [];
	const unsubscribe = manager[" subscribe"]((event) => events.push(event));
	return { manager, events, unsubscribe };
}

describe("createToastManager", () => {
	it("emits add with a generated or given id, as a starting toast", () => {
		const { manager, events } = setup();
		const generated = manager.add({ title: "one" });
		expect(manager.add({ id: "given" })).toBe("given");
		expect(generated).toEqual(expect.any(String));
		expect(events).toEqual([
			{ action: "add", options: { title: "one", id: generated, transitionStatus: "starting" } },
			{ action: "add", options: { id: "given", transitionStatus: "starting" } },
		]);
	});

	it("emits close and update with their arguments, and stops after unsubscribing", () => {
		const { manager, events, unsubscribe } = setup();
		manager.close("a");
		manager.update("a", { title: "new" });
		unsubscribe();
		manager.close("b");
		expect(events).toEqual([
			{ action: "close", options: { id: "a" } },
			{ action: "update", options: { id: "a", updates: { title: "new" } } },
		]);
	});

	it("returns the promise a subscriber tracks, or the given one without a subscriber", async () => {
		const { manager, events } = setup();
		const tracked = Promise.resolve("tracked");
		const options = { loading: "l", success: "s", error: "e" };
		manager[" subscribe"]((event) => {
			const setPromise = (event.options as { setPromise?: (p: Promise<string>) => void })
				.setPromise;
			setPromise?.(tracked);
		});
		const given = Promise.resolve("given");
		expect(manager.promise(given, options)).toBe(tracked);
		expect(events[0]).toMatchObject({ action: "promise", options: { promise: given } });

		const alone = createToastManager();
		expect(alone.promise(given, options)).toBe(given);
		await expect(given).resolves.toBe("given");
	});
});
