// FilterQuery: the query of a filterable popup's input. An edit reports `input-change`, or
// `input-clear` when it empties the input; a closing popup keeps showing its last query and clears
// it with `popup-close` once it unmounts, or at once when it reopens; edits while closing are lost.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { FilterQuery } from "../../../src/foundation/filter/index.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const CLOSE_EVENT = event("none");

/**
 * A query over a popup the test opens and closes. `onValueChange` records each change with its
 * reason; `decline` names the reasons it cancels. The query is connected unless `connected` is false.
 */
function setup(options: { value?: string; defaultValue?: string; decline?: string[] } = {}) {
	const state = $state({ value: options.value, open: true, mounted: true });
	const onValueChange = vi.fn((_value: string, details: { reason: string; cancel(): void }) => {
		if (options.decline?.includes(details.reason)) {
			details.cancel();
		}
	});
	const query = new FilterQuery(() => ({ defaultValue: options.defaultValue, onValueChange }), {
		value: bound(
			() => state.value,
			(next) => (state.value = next),
		),
		popup: {
			get open() {
				return state.open;
			},
			get mounted() {
				return state.mounted;
			},
		},
		closeEvent: () => CLOSE_EVENT,
	});
	const disconnect = root(() => query.connect());
	flushSync();
	/** Each change's value and reason. */
	const changes = () => onValueChange.mock.calls.map(([value, details]) => [value, details.reason]);
	return { query, state, onValueChange, changes, disconnect };
}

/** Starts the popup's exit: it closes, and stays mounted while its exit runs. */
function close(state: { open: boolean; mounted: boolean }) {
	state.open = false;
	flushSync();
}

/** Ends the exit: the popup unmounts. */
function unmount(state: { open: boolean; mounted: boolean }) {
	state.mounted = false;
	flushSync();
}

describe("FilterQuery", () => {
	describe("edits", () => {
		it("reports an edit as input-change, and one that empties the input as input-clear", () => {
			const { query, changes } = setup();
			const input = event("input");
			query.edit("ja", input);
			flushSync();
			expect(query.value).toBe("ja");
			expect(query.shown).toBe("ja");
			query.edit("", input);
			flushSync();

			expect(changes()).toEqual([
				["ja", REASONS.inputChange],
				["", REASONS.inputClear],
			]);
			expect(query.value).toBe("");
		});

		it("keeps the query when the app cancels an edit", () => {
			const { query } = setup({ defaultValue: "ja", decline: [REASONS.inputChange] });
			query.edit("jap", event("input"));
			flushSync();

			expect(query.value).toBe("ja");
		});

		it("reports a clear press as clear-press", () => {
			const { query, changes } = setup({ defaultValue: "ja" });
			query.clear(event("click"));
			flushSync();

			expect(changes()).toEqual([["", REASONS.clearPress]]);
			expect(query.shown).toBe("");
		});

		it("ignores an edit while the popup closes", () => {
			const { query, state, onValueChange } = setup({ defaultValue: "ja" });
			close(state);
			query.edit("jam", event("input"));
			flushSync();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(query.shown).toBe("ja");
		});
	});

	describe("closing", () => {
		it("keeps showing the query while the popup closes, and clears it once it unmounts", () => {
			const { query, state, changes } = setup({ defaultValue: "ja" });
			close(state);
			expect(query.shown).toBe("ja");
			expect(changes()).toEqual([]);

			unmount(state);

			expect(changes()).toEqual([["", REASONS.popupClose]]);
			expect(query.shown).toBe("");
			expect(query.value).toBe("");
		});

		it("clears the query at once when the popup reopens before its exit ends", () => {
			const { query, state, changes } = setup({ defaultValue: "ja" });
			close(state);
			state.open = true;
			flushSync();

			expect(changes()).toEqual([["", REASONS.popupClose]]);
			expect(query.shown).toBe("");
		});

		it("clears the query when the popup's owner goes away during the exit", () => {
			const { state, changes, disconnect } = setup({ defaultValue: "ja" });
			close(state);
			disconnect();

			expect(changes()).toEqual([["", REASONS.popupClose]]);
		});

		it("reports nothing when the popup closes with an empty query", () => {
			const { state, onValueChange } = setup();
			close(state);
			unmount(state);

			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("keeps a query the app declines to clear, and shows it on the next opening", () => {
			const { query, state } = setup({ value: "jap", decline: [REASONS.popupClose] });
			close(state);
			unmount(state);
			expect(query.value).toBe("jap");

			state.open = true;
			state.mounted = true;
			flushSync();

			expect(query.shown).toBe("jap");
		});

		it("passes the platform's event with the close's clear, which has none of its own", () => {
			const { state, onValueChange } = setup({ defaultValue: "ja" });
			close(state);
			unmount(state);

			expect(onValueChange.mock.calls[0]![1]).toMatchObject({ event: CLOSE_EVENT });
		});
	});
});
