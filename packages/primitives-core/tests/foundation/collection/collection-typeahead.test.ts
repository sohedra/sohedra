// Typeahead: which item typed characters match and from where, cycling through a first letter, the
// session's string and when it ends (a pause, focus leaving, the list opening or closing), and which
// keys it stops.
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { Typeahead, type TypeaheadList } from "../../../src/foundation/collection/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { keyInput, type ListItem, navigableList } from "../../kit/kit-list.js";

type MutableList = { -readonly [K in keyof TypeaheadList]: TypeaheadList[K] };

const FRUIT: readonly ListItem[] = [
	{ label: "Apple" },
	{ label: "Banana" },
	{ label: "Blueberry", hidden: true },
	{ label: "Cherry" },
	{ label: "Blackberry" },
];

/** A typeahead over an open list of `items`, highlighted at `activeIndex`. */
function setup(
	items: readonly ListItem[] = FRUIT,
	initial: Partial<MutableList> = {},
	disabledIndices?: readonly number[],
) {
	const { scheduler } = createFakePlatform();
	const onTyping = vi.fn();
	const typeahead = new Typeahead(() => ({ onTyping, disabledIndices }), { scheduler });
	const list: MutableList = {
		...navigableList(items),
		activeIndex: null,
		selectedIndex: null,
		open: true,
		...initial,
	};
	return { typeahead, list, scheduler, onTyping };
}

/** An open list whose highlight follows the last match, typed into one key per character. */
function typedList(labels: readonly string[] = ["one", "two", "three"]) {
	const { typeahead, list, scheduler } = setup(labels.map((label) => ({ label })));
	const onMatch = vi.fn();
	function keyboard(text: string) {
		for (const character of text) {
			const { match } = typeahead.keyDown(keyInput(character), list);
			if (match !== null) {
				list.activeIndex = match;
				onMatch(match);
			}
		}
	}
	return { keyboard, onMatch, scheduler };
}

describe("Typeahead", () => {
	it("matches from the item after the highlight, skipping hidden items, and cycles", () => {
		const { typeahead, list } = setup(FRUIT, { activeIndex: 0 });
		expect(typeahead.keyDown(keyInput("b"), list)).toEqual({ stop: true, match: 1 });
		expect(typeahead.keyDown(keyInput("b"), { ...list, activeIndex: 1 }).match).toBe(4);
	});

	it("starts from the current highlight and loops past the last item", () => {
		const {
			keyboard,
			onMatch: spy,
			scheduler,
		} = typedList(["Toy Story 2", "Toy Story 3", "Toy Story 4"]);

		keyboard("t");
		keyboard("o");
		keyboard("y");
		expect(spy).toHaveBeenCalledWith(0);

		spy.mockReset();

		keyboard("t");
		keyboard("o");
		keyboard("y");
		expect(spy).not.toHaveBeenCalled();

		scheduler.advance(750);

		keyboard("t");
		keyboard("o");
		keyboard("y");
		expect(spy).toHaveBeenCalledWith(1);

		scheduler.advance(750);

		keyboard("t");
		keyboard("o");
		keyboard("y");
		expect(spy).toHaveBeenCalledWith(2);

		scheduler.advance(750);

		keyboard("t");
		keyboard("o");
		keyboard("y");
		expect(spy).toHaveBeenCalledWith(0);
	});

	it("matches an uppercase character, as typed with Caps Lock", () => {
		const { keyboard, onMatch: spy } = typedList();

		keyboard("T");
		expect(spy).toHaveBeenCalledWith(1);
	});

	it("doesn't depend on locale-sensitive lowercasing", () => {
		const toLocaleLowerCase = String.prototype.toLocaleLowerCase;
		const toLocaleLowerCaseSpy = vi
			.spyOn(String.prototype, "toLocaleLowerCase")
			.mockImplementation(function lowerWithTurkishLocale(this: string) {
				return toLocaleLowerCase.call(this, "tr");
			});
		onTestFinished(() => toLocaleLowerCaseSpy.mockRestore());

		const { keyboard, onMatch: spy } = typedList(["Istanbul"]);

		keyboard("i");
		expect(spy).toHaveBeenCalledWith(0);
	});

	it("starts a session from the selected item rather than the highlight", () => {
		const { typeahead, list } = setup(FRUIT, { activeIndex: 0, selectedIndex: 3 });
		expect(typeahead.keyDown(keyInput("b"), list).match).toBe(4);
	});

	it("types a label's letters instead of cycling when a label starts with a double letter", () => {
		const { typeahead, list } = setup([{ label: "lion" }, { label: "llama" }]);
		expect(typeahead.keyDown(keyInput("l"), list).match).toBe(0);
		expect(typeahead.keyDown(keyInput("l"), list).match).toBe(1);
	});

	it("skips the disabled indices it is given", () => {
		const { typeahead, list } = setup(FRUIT, {}, [1]);
		expect(typeahead.keyDown(keyInput("b"), list).match).toBe(4);
	});

	it("doesn't stop a character while the list is closed", () => {
		const { typeahead, list } = setup(FRUIT, { open: false });
		expect(typeahead.keyDown(keyInput("c"), list)).toEqual({ stop: false, match: 3 });
	});

	it("forgets a string no item matches, and the session is over", () => {
		const { typeahead, list, onTyping } = setup();
		expect(typeahead.keyDown(keyInput("z"), list)).toEqual({ stop: true, match: null });
		expect(typeahead.typing).toBe(false);
		expect(onTyping).toHaveBeenLastCalledWith(false);
	});

	it("ignores modifier keys and continues a session with Space", () => {
		const { typeahead, list } = setup();
		expect(typeahead.keyDown(keyInput("a", { ctrlKey: true }), list)).toEqual({
			stop: false,
			match: null,
		});
		typeahead.keyDown(keyInput("c"), list);
		expect(typeahead.keyDown(keyInput(" "), list).stop).toBe(true);
	});

	it("begins no session with Space, also where an item's text starts with one", () => {
		const { typeahead, list, onTyping } = setup([{ label: " Apple" }, { label: "Banana" }], {
			open: false,
		});
		expect(typeahead.keyDown(keyInput(" "), list)).toEqual({ stop: false, match: null });
		expect(typeahead.typing).toBe(false);
		expect(onTyping).not.toHaveBeenCalled();
		expect(typeahead.keyDown(keyInput("b"), list).match).toBe(1);
	});

	describe("the session", () => {
		it("ends after a pause of 750 ms", () => {
			const { typeahead, list, scheduler, onTyping } = setup();
			typeahead.keyDown(keyInput("b"), list);
			expect(onTyping).toHaveBeenLastCalledWith(true);
			scheduler.advance(749);
			expect(typeahead.typing).toBe(true);
			scheduler.advance(1);
			expect(typeahead.typing).toBe(false);
			expect(onTyping).toHaveBeenLastCalledWith(false);
		});

		it("keeps the session when the list closes with a selection, and resets it otherwise", () => {
			const { typeahead, list, onTyping } = setup();
			typeahead.keyDown(keyInput("b"), list);
			// A closed select keeps typing through its selection.
			typeahead.openChanged(false, 1);
			expect(typeahead.typing).toBe(true);
			typeahead.openChanged(true, 1);
			expect(typeahead.typing).toBe(false);
			expect(onTyping).toHaveBeenLastCalledWith(false);
			typeahead.keyDown(keyInput("b"), list);
			typeahead.openChanged(false, null);
			expect(typeahead.typing).toBe(false);
		});

		it("survives focus moving between the trigger and the popup, and ends when focus leaves", () => {
			const { typeahead, list, onTyping } = setup();
			typeahead.keyDown(keyInput("b"), list);
			typeahead.focusOut(true);
			expect(typeahead.typing).toBe(true);
			typeahead.focusOut(false);
			expect(typeahead.typing).toBe(false);
			expect(onTyping).toHaveBeenLastCalledWith(false);
		});

		it("drops its pending end once its owner stops it", () => {
			const { typeahead, list, scheduler } = setup();
			typeahead.keyDown(keyInput("b"), list);
			expect(scheduler.pending.timeouts).toBe(1);
			typeahead.stop();
			expect(scheduler.pending.timeouts).toBe(0);
		});
	});
});
