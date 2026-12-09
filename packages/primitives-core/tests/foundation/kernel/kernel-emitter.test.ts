// Emitter: listeners per event, called in the order they were added, each removed by what `on`
// returned or by `off`.
import { describe, expect, it } from "vitest";

import { Emitter } from "../../../src/foundation/kernel/index.js";

describe("Emitter", () => {
	it("calls an event's listeners in the order they were added, until each is removed", () => {
		const emitter = new Emitter<{ change: number; other: string }>();
		const heard: string[] = [];
		const removeFirst = emitter.on("change", (value) => heard.push(`first ${value}`));
		emitter.on("change", (value) => heard.push(`second ${value}`));
		emitter.on("other", (value) => heard.push(`other ${value}`));

		emitter.emit("change", 1);
		removeFirst();
		emitter.emit("change", 2);

		expect(heard).toEqual(["first 1", "second 1", "second 2"]);
	});

	it("keeps a listener added twice once, in its first place", () => {
		const emitter = new Emitter<{ change: number }>();
		const heard: string[] = [];
		const first = (value: number) => heard.push(`first ${value}`);
		emitter.on("change", first);
		emitter.on("change", (value) => heard.push(`second ${value}`));
		const remove = emitter.on("change", first);

		emitter.emit("change", 1);
		remove();
		emitter.emit("change", 2);

		expect(heard).toEqual(["first 1", "second 1", "second 2"]);
	});

	it("removes a listener by `off` as by what `on` returned, and ignores one it doesn't have", () => {
		const emitter = new Emitter<{ change: number }>();
		const heard: number[] = [];
		const listener = (value: number) => heard.push(value);
		emitter.on("change", listener);
		emitter.off("change", () => {});

		emitter.emit("change", 1);
		emitter.off("change", listener);
		emitter.emit("change", 2);

		expect(heard).toEqual([1]);
	});
});
