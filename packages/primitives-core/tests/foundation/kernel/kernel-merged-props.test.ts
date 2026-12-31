// createPropsMerge: the merge rule every platform shares, with the names a platform gives its
// handlers and what it calls an event. The web's cases for each kind of prop run on its own merge.
import { describe, expect, it } from "vitest";

import {
	createPropsMerge,
	type MergedProps,
	type SohedraEvent,
} from "../../../src/foundation/kernel/index.js";

/** A merge whose handlers are `on[A-Z]` and whose events are objects, as the terminal's are. */
const merge = createPropsMerge<MergedProps>({
	isHandlerName: (name) => /^on[A-Z]/.test(name),
	isEvent: (value): value is object => typeof value === "object" && value !== null,
});

/** Calls the merged prop `key` as a handler. */
function call(merged: MergedProps, key: string, ...args: unknown[]): unknown {
	return (merged[key] as (...args: unknown[]) => unknown)(...args);
}

describe("createPropsMerge", () => {
	it("chains the handlers its platform names, rightmost first", () => {
		const calls: string[] = [];
		const merged = merge([
			{ onMouseDown: () => calls.push("ours"), onclick: "ours" },
			{ onMouseDown: () => calls.push("theirs"), onclick: "theirs" },
		]);
		call(merged, "onMouseDown", {});
		expect(calls).toEqual(["theirs", "ours"]);
		expect(merged.onclick).toBe("theirs");
	});

	it("lets the later handler skip the earlier ones, on an event its platform knows", () => {
		const calls: string[] = [];
		const merged = merge([
			{ onKeyDown: () => calls.push("ours") },
			{ onKeyDown: (event: SohedraEvent<object>) => event.preventSohedraHandler?.() },
		]);
		call(merged, "onKeyDown", { name: "enter" });
		expect(calls).toEqual([]);
		call(merged, "onKeyDown", "enter");
		expect(calls).toEqual(["ours"]);
	});

	it("keeps the earlier handler when the later one is null or undefined", () => {
		const calls: string[] = [];
		const ours = { onMouseDown: () => calls.push("ours") };
		call(merge([ours, { onMouseDown: null }]), "onMouseDown", {});
		call(merge([ours, { onMouseDown: undefined }]), "onMouseDown", {});
		expect(calls).toEqual(["ours", "ours"]);
	});

	it("skips the earlier handlers for that one event only", () => {
		let skip = true;
		const calls: string[] = [];
		const merged = merge([
			{ onKeyDown: () => calls.push("ours") },
			{
				onKeyDown: (event: SohedraEvent<object>) => {
					if (skip) {
						event.preventSohedraHandler();
					}
				},
			},
		]);
		call(merged, "onKeyDown", {});
		skip = false;
		call(merged, "onKeyDown", {});
		expect(calls).toEqual(["ours"]);
	});

	it("keeps attachments, joins styles and lists classes, theirs first", () => {
		const key = Symbol("attachment");
		const attach = () => {};
		const merged = merge([
			{ class: "ours", style: "top: 0;", [key]: attach },
			{ class: "theirs", style: "top: 1px" },
		]);
		expect(merged).toEqual({
			class: ["theirs", "ours"],
			style: "top: 0; top: 1px",
			[key]: attach,
		});
	});

	it("gives a function source the props so far, and takes what it returns", () => {
		const merged = merge([{ id: "a", title: "x" }, ({ id }) => ({ id: `${String(id)}b` })]);
		expect(merged).toEqual({ id: "ab" });
		expect(merge([])).toEqual({});
	});
});
