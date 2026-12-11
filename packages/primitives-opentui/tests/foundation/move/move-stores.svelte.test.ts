// The terminal's key map driving core's stores, with no change to them: a tablist's roving tab stop
// and a slider's thumb, fed raw terminal input, do what they do for the web's keys.
import { parseKeypress } from "@opentui/core";
import {
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "@sohedra/primitives-core/foundation/form";
import { bound, inertPlatform, type Orientation } from "@sohedra/primitives-core/foundation/kernel";
import { SliderStore } from "@sohedra/primitives-core/slider";
import { TabsListStore, TabsStore } from "@sohedra/primitives-core/tabs";
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import { readMove } from "../../../src/index.js";

const UP = "\x1b[A";
const DOWN = "\x1b[B";
const RIGHT = "\x1b[C";
const LEFT = "\x1b[D";
const HOME = "\x1b[H";
const END = "\x1b[F";
const PAGE_UP = "\x1b[5~";
const PAGE_DOWN = "\x1b[6~";
const CTRL_RIGHT = "\x1b[1;5C";
const CTRL_HOME = "\x1b[1;5H";
const SUPER_END = "\x1b[1;9F";
const SHIFT_UP = "\x1b[1;2A";

/** The move the key map reads from the raw input `sequence`; `null` for one that makes none. */
function moveOf(sequence: string) {
	const key = parseKeypress(sequence);
	return key === null ? null : readMove(key);
}

/** Runs `fn` in an effect root, as a component's script runs, destroyed when the test finishes. */
function inRoot(fn: () => void): void {
	onTestFinished($effect.root(fn));
	flushSync();
}

/** A tablist of three tabs, the first holding the tab stop. */
function tablist(options: { orientation?: Orientation; rtl?: boolean } = {}) {
	const tabs = [{}, {}, {}];
	const order = {
		compare: (a: unknown, b: unknown) => tabs.indexOf(a as object) - tabs.indexOf(b as object),
	};
	let value: unknown = 0;
	let list!: TabsListStore;
	inRoot(() => {
		const root = new TabsStore(
			() => ({
				value: 0,
				defaultValue: undefined,
				onValueChange: undefined,
				orientation: options.orientation,
			}),
			{
				value: bound(
					() => value,
					(next) => (value = next),
				),
				placement: () => ({ left: 0, top: 0 }),
				platform: { ...inertPlatform, order },
			},
		);
		list = new TabsListStore(
			() => ({ activateOnFocus: false, loopFocus: undefined, rtl: options.rtl ?? false }),
			{ root, order },
		);
		const collection = list.roving.collection;
		for (const [index, tab] of tabs.entries()) {
			collection.register(
				tab,
				{
					metadata: { disabled: false, id: `tab-${index}`, value: index },
					facts: () => ({
						label: String(index),
						hidden: false,
						disabled: false,
						nativelyDisabled: false,
					}),
				},
				collection.createOwner(),
			);
		}
	});
	list.roving.highlight(0);
	/** Where `sequence` takes the tab stop; `null` when it leaves the key alone. */
	return (sequence: string): number | null => {
		const input = moveOf(sequence);
		return input === null ? null : list.roving.move(input, { textInput: null });
	};
}

describe("a tablist's roving tab stop", () => {
	it("moves along a horizontal tablist and wraps, leaving Up and Down alone", () => {
		const press = tablist();
		expect(press(RIGHT)).toBe(1);
		expect(press(DOWN)).toBeNull();
		expect(press(UP)).toBeNull();
		expect(press(LEFT)).toBe(0);
		expect(press(LEFT)).toBe(2);
	});

	it("goes to the ends, but not with Control or Super held", () => {
		const press = tablist();
		expect(press(END)).toBe(2);
		expect(press(HOME)).toBe(0);
		expect(press(CTRL_HOME)).toBeNull();
		expect(press(SUPER_END)).toBeNull();
	});

	it("keeps Up and Down in a vertical right-to-left tablist, leaving Left and Right alone", () => {
		const press = tablist({ orientation: "vertical", rtl: true });
		expect(press(DOWN)).toBe(1);
		expect(press(UP)).toBe(0);
		expect(press(LEFT)).toBeNull();
		expect(press(RIGHT)).toBeNull();
	});

	it("swaps Left and Right in a horizontal right-to-left tablist", () => {
		const press = tablist({ rtl: true });
		expect(press(LEFT)).toBe(1);
		expect(press(RIGHT)).toBe(0);
	});

	it("leaves a page and a key that makes no move alone", () => {
		const press = tablist();
		expect(press(PAGE_DOWN)).toBeNull();
		expect(press("a")).toBeNull();
	});
});

describe("a slider's thumb", () => {
	/** A slider at 20 stepping by 1, or 10 a page; returns the value `sequence` takes its thumb to. */
	function slider() {
		let value: number | readonly number[] | undefined = 20;
		let store!: SliderStore;
		inRoot(() => {
			store = new SliderStore(
				() => ({
					id: "slider",
					value: undefined,
					defaultValue: 20,
					onValueChange: undefined,
					onValueCommitted: undefined,
					disabled: undefined,
					min: undefined,
					max: undefined,
					step: undefined,
					largeStep: 10,
					minStepsBetweenValues: undefined,
					orientation: undefined,
					thumbCollisionBehavior: undefined,
					thumbAlignment: undefined,
					name: undefined,
					form: undefined,
					format: undefined,
					locale: undefined,
					ariaLabelledBy: undefined,
					rtl: false,
				}),
				{
					value: bound(
						() => value,
						(next) => (value = next),
					),
					field: NULL_FIELD,
					fieldset: NULL_FIELDSET,
					labelable: NULL_LABELABLE,
					platform: inertPlatform,
					formEvent: (event) => event,
				},
			);
		});
		return (sequence: string): number | null => {
			const input = moveOf(sequence);
			return input === null ? null : store.moveValue(0, input);
		};
	}

	it("steps with the arrows, by a page with Shift, Page Up or Page Down", () => {
		const press = slider();
		expect(press(RIGHT)).toBe(21);
		expect(press(LEFT)).toBe(19);
		expect(press(UP)).toBe(21);
		expect(press(SHIFT_UP)).toBe(30);
		expect(press(PAGE_UP)).toBe(30);
		expect(press(PAGE_DOWN)).toBe(10);
	});

	it("goes to the ends with Home and End", () => {
		const press = slider();
		expect(press(HOME)).toBe(0);
		expect(press(END)).toBe(100);
	});

	it("steps with an arrow while Control is held", () => {
		expect(slider()(CTRL_RIGHT)).toBe(21);
	});

	it("makes no move from a key that names none", () => {
		expect(slider()("a")).toBeNull();
	});
});
