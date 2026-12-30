import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { later } from "../../kit/kit-time.js";
import {
	byId,
	cards,
	drag,
	drawn,
	drawPhone,
	holdClock,
	letGo,
	settled,
	tap,
	toasts,
} from "../../kit/kit-toast.js";

holdClock();

/** The classes of the first toast. */
const classes = () => String(cards()[0]!.attribute("class")).split(" ");
/** The toasts that are past the limit. */
const limited = () =>
	toasts().filter((_, index) => String(cards()[index]!.attribute("class")).includes("ui-limited"));

describe("Toasts past the provider's `limit`", () => {
	it("are out of reach, the oldest first, until there is room", async () => {
		const { manager, add } = await drawPhone();
		for (const id of ["one", "two", "three"]) {
			await add(id);
		}
		expect(limited()).toEqual([]);
		await add("four");
		expect([toasts().length, limited()]).toEqual([4, ["one"]]);
		const one = cards().at(-1)!;
		expect(one.attribute("accessibility-elements-hidden")).toBe(true);
		expect(one.attribute("event-through")).toBe(true);
		expect(one).toHaveStyle({ "pointer-events": "none" });
		manager.close("three");
		await settled();
		expect([limited(), byId("one").attribute("event-through")]).toEqual([[], false]);
		expect(byId("one")).toHaveStyle({ "pointer-events": "auto" });
	});

	it("make room at once for a toast on its way out", async () => {
		const { add } = await drawPhone({ limit: 1 });
		await add("one");
		await add("two");
		startTransitions();
		await tap("two close");
		expect([toasts(), limited()]).toEqual([["two", "one"], []]);
	});

	it("follow a new `limit`, and an update leaves them there", async () => {
		const { add, rerender } = await drawPhone({ limit: 1 });
		await add("one");
		await add("two");
		await add("one", { title: "Again" });
		expect(limited()).toEqual(["one"]);
		await rerender({ limit: 2 });
		expect(limited()).toEqual([]);
	});

	it("go after their own time too", async () => {
		const { add } = await drawPhone({ limit: 1 });
		await add("one", { timeout: 1000 });
		await add("two", { timeout: 0 });
		await later(1000);
		await later();
		expect(toasts()).toEqual(["two"]);
	});
});

describe("A toast's place in the stack", () => {
	const placeOf = (index: number) =>
		["--toast-index", "--toast-offset-y", "--toast-height"].map((name) =>
			cards()[index]!.style(name),
		);

	it("is told to its styles, with its content's height and those in front of it", async () => {
		const { add } = await drawPhone();
		await add("one");
		await add("two");
		await fireEvent.layout(byId("two content"), { left: 0, top: 0, width: 300, height: 80 });
		// The card itself may be as high as the stack.
		await fireEvent.layout(byId("two"), { left: 0, top: 0, width: 300, height: 10 });
		expect([placeOf(0), placeOf(1)]).toEqual([
			["0", "0px", "80px"],
			["1", "80px", "48px"],
		]);
		expect(byId("viewport").style("--toast-frontmost-height")).toBe("80px");
		const behind = ["two", "one"].map((id) =>
			String(byId(`${id} content`).attribute("class")).includes("ui-behind"),
		);
		expect(behind).toEqual([false, true]);
	});

	it("is measured by the card itself without a Toast.Content", async () => {
		const { add, rerender } = await drawPhone();
		await add("one");
		expect(placeOf(0)).toEqual(["0", "0px", "48px"]);
		await rerender({ cards: { hasContent: false } });
		await fireEvent.layout(byId("one"), { left: 0, top: 0, width: 300, height: 64 });
		expect(placeOf(0)).toEqual(["0", "0px", "64px"]);
	});

	it("moves up as one in front of it leaves, which keeps its own on its way out", async () => {
		const { add } = await drawPhone();
		for (const id of ["one", "two", "three"]) {
			await add(id);
		}
		startTransitions();
		await tap("two close");
		expect(placeOf(1).slice(0, 2)).toEqual(["1", "48px"]);
		expect(placeOf(2).slice(0, 2)).toEqual(["1", "48px"]);
	});

	it("is told anew when the app's card shows another toast, which starts at rest", async () => {
		const { add } = await drawPhone({ cards: { isByPlace: true } });
		await add("one");
		await add("two");
		await drag("two title", [
			[2, 0],
			[80, 0],
		]);
		await letGo("two title");
		await later();
		expect([toasts(), byId("one title").text, placeOf(0)]).toEqual([
			["one"],
			"one",
			["0", "0px", "48px"],
		]);
		expect(byId("one").style("--toast-swipe-movement-x")).toBe("0px");
		expect(classes().join()).not.toContain("ui-swipe");
		await tap("one close");
		await later();
		expect(toasts()).toEqual([]);
	});
});

describe("A toast's transitions", () => {
	it("start from a style of their own until it is measured, and end with one", async () => {
		const seen: string[] = [];
		const { add } = await drawPhone({
			cards: {
				root: {
					class: ({ transitionStatus }) => {
						seen.push(transitionStatus ?? "settled");
						return "card";
					},
				},
			},
		});
		await add("one");
		expect([seen[0], seen.at(-1)]).toEqual(["starting", "settled"]);
		startTransitions();
		await tap("one close");
		expect(classes()).toContain("ui-ending-style");
		await fireEvent(byId("one"), "transitionend");
		await later();
		expect(toasts()).toEqual([]);
	});

	it("start again for a toast that comes back while it is on its way out", async () => {
		const { manager, add } = await drawPhone();
		await add("one");
		startTransitions();
		manager.close("one");
		await settled();
		expect(classes()).toContain("ui-ending-style");
		// Its size is the same, of which Lynx says nothing.
		manager.add({ id: "one", title: "Again" });
		await drawn();
		expect(classes()).not.toContain("ui-ending-style");
		expect(classes()).not.toContain("ui-starting-style");
		expect(byId("one").style("--toast-height")).toBe("48px");
	});
});
