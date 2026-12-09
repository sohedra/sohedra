// The signal the binding keeps its own state in: an effect that reads it re-runs when it is
// written, also when the write comes while Svelte runs an effect; a read outside one tracks nothing.

import { describe, expect, it } from "@rstest/core";
import { flushSync, untrack } from "svelte";
// @ts-expect-error -- Svelte publishes no types for its internal modules; the cast below gives these ones'.
import * as internal from "svelte/internal/client";

import { signal } from "../../../../src/svelte/runtime/index.ts";

// Boundary: the functions of Svelte's client runtime the test reads, typed by what they do.
const { derived, effect_root, get, render_effect } = internal as {
	derived(run: () => unknown): object;
	effect_root(run: () => void): () => void;
	get(signal: object): unknown;
	render_effect(run: () => void): void;
};

describe("a signal", () => {
	it("re-runs an effect that reads it when it is written", () => {
		const shown = signal(false);
		const seen: boolean[] = [];
		const stop = effect_root(() => render_effect(() => void seen.push(shown.read())));
		shown.write(true);
		flushSync();
		stop();
		expect(seen).toEqual([false, true]);
	});

	it("is written while an effect runs, and its readers re-run at the next flush", () => {
		const shown = signal(false);
		const seen: boolean[] = [];
		const stop = effect_root(() => {
			render_effect(() => void seen.push(shown.read()));
			render_effect(() => shown.write(true));
		});
		expect(seen).toEqual([false]);
		flushSync();
		stop();
		expect(seen).toEqual([false, true]);
	});

	it("is written while Svelte computes a derived, without an error", () => {
		const opened = signal(false);
		const seen: boolean[] = [];
		const stop = effect_root(() => render_effect(() => void seen.push(opened.read())));
		const writes = derived(() => opened.write(true));
		expect(() => get(writes)).not.toThrow();
		flushSync();
		stop();
		expect(seen).toEqual([false, true]);
	});

	it("gives its value to an untracked read, which no write re-runs", () => {
		const shown = signal(1);
		const runs: number[] = [];
		const stop = effect_root(() => render_effect(() => void runs.push(untrack(shown.read))));
		shown.write(2);
		flushSync();
		stop();
		expect(runs).toEqual([1]);
		expect(shown.read()).toBe(2);
	});

	it("re-runs no reader for a write of the value it holds", () => {
		const shown = signal(1);
		const runs: number[] = [];
		const stop = effect_root(() => render_effect(() => void runs.push(shown.read())));
		shown.write(1);
		flushSync();
		stop();
		expect(runs).toEqual([1]);
	});

	it("re-runs every effect that reads it", () => {
		const shown = signal(1);
		const runs: string[] = [];
		const stop = effect_root(() => {
			render_effect(() => void runs.push(`a${shown.read()}`));
			render_effect(() => void runs.push(`b${shown.read()}`));
		});
		shown.write(2);
		flushSync();
		stop();
		expect(runs).toEqual(["a1", "b1", "a2", "b2"]);
	});

	it("takes a write once its last reader is gone, and re-runs a reader that comes after", async () => {
		const shown = signal(1);
		const stopFirst = effect_root(() => render_effect(() => void shown.read()));
		stopFirst();
		await Promise.resolve();
		expect(() => shown.write(2)).not.toThrow();
		const runs: number[] = [];
		const stop = effect_root(() => render_effect(() => void runs.push(shown.read())));
		shown.write(3);
		flushSync();
		stop();
		expect(runs).toEqual([2, 3]);
	});
});
