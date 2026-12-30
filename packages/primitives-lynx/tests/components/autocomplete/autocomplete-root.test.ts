import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	confirm,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	tap,
	type,
	typed,
} from "../../kit/kit-autocomplete.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { TAGS } from "./fixtures/app-autocomplete.svelte";

holdTimers();

describe("Autocomplete on a phone", () => {
	it("opens as something is typed, not on a tap, and an item fills its text in", async () => {
		const { log } = await drawPhone();
		await tap("input");
		expect(log).toEqual([]);
		await type("f");
		expect(items()).toEqual(["feature", "fix"]);
		await tap("fix");
		await later();
		expect(log).toEqual([
			'"f" input-change',
			"open input-change",
			'"fix" item-press',
			"close item-press",
		]);
		expect([typed(), byId("value").text, isShown("popup")]).toEqual(["fix", "fix", false]);
	});

	it("opens on a tap with `openOnInputClick`, on what its text matches", async () => {
		const { log } = await drawPhone({ openOnInputClick: true, defaultValue: "fix" });
		await tap("input");
		expect([log, items()]).toEqual([["open input-press"], ["fix"]]);
	});

	it("keeps a text that is no item, as it closes and opens again", async () => {
		const { log } = await drawPhone();
		await type("own tag");
		expect(byId("empty").text).toBe("No tag");
		await tap("page");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["own tag", false]);
		await tap("trigger");
		expect([typed(), items()]).toEqual(["own tag", []]);
		expect(log.filter((entry) => entry.startsWith('"'))).toHaveLength(7);
	});

	it("marks no item as chosen: its text is its value", async () => {
		await drawPhone({ defaultValue: "fix", defaultOpen: true });
		expect([highlighted(), classesOf("fix").includes("ui-selected")]).toEqual([[], false]);
		expect(classesOf("group")).not.toContain("ui-placeholder");
	});

	it("closes as its text is emptied, whose items it lists with the trigger", async () => {
		const { log } = await drawPhone();
		await type("f");
		await type("");
		await later();
		expect([isShown("popup"), log.at(-1)]).toEqual([false, "close input-clear"]);
		await tap("trigger");
		expect(items()).toEqual(TAGS);
	});

	it("has its text cleared by its button, which comes with it", async () => {
		const { log } = await drawPhone();
		expect(isShown("clear")).toBe(false);
		await type("own");
		expect(isShown("clear")).toBe(true);
		await tap("clear");
		await later();
		expect([typed(), isShown("clear"), log.at(-1)]).toEqual(["", false, '"" clear-press']);
	});

	it("keeps its text in the popup, shown on the trigger, from one opening to the next", async () => {
		await drawPhone({ isInside: true });
		await tap("trigger");
		await type("fe");
		await tap("feature");
		await later();
		expect(byId("value").text).toBe("feature");
		await tap("trigger");
		expect([typed(), items()]).toEqual(["feature", ["feature"]]);
	});

	it("opens while it is read-only, but takes no item", async () => {
		const { log } = await drawPhone({ readOnly: true, defaultValue: "f" });
		await tap("trigger");
		await tap("fix");
		expect([typed(), isShown("popup"), log]).toEqual(["f", true, ["open trigger-press"]]);
	});

	it("takes the first match with the confirm key, with `autoHighlight`", async () => {
		await drawPhone({ autoHighlight: true });
		await type("fi");
		await confirm();
		await later();
		expect(typed()).toBe("fix");
	});

	it("shows no text where its value is null, and a list of texts as one", async () => {
		const { unmount } = await drawPhone({ value: null });
		expect(typed()).toBe("");
		unmount();
		await drawPhone({ defaultValue: ["fi", "x"] });
		expect(byId("value").text).toBe("fix");
	});
});

describe("Autocomplete's modes", () => {
	it.each([
		{ mode: "list", listed: ["docs"], shown: "do" },
		{ mode: "both", listed: ["docs"], shown: "docs" },
		{ mode: "inline", listed: TAGS, shown: "feature" },
		{ mode: "none", listed: TAGS, shown: "do" },
	] as const)("with $mode, list $listed.length and show $shown on an arrow", async (props) => {
		const { log, desktop } = await drawDesktop({ mode: props.mode });
		await desktop.type("do");
		expect(items()).toEqual(props.listed);
		log.length = 0;
		await desktop.press("ArrowDown");
		expect([highlighted(), typed()]).toEqual([[props.listed[0]], props.shown]);
		expect([items(), log]).toEqual([props.listed, []]);
	});

	it("give the typed text back once the highlight is gone, and as the list closes", async () => {
		const { log, desktop } = await drawDesktop({ mode: "both" });
		await desktop.type("f");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect([typed(), byId("value").text]).toEqual(["fix", "fix"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), typed()]).toEqual([[], "f"]);
		await desktop.press("ArrowDown");
		expect(typed()).toBe("feature");
		await desktop.press("Escape");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["f", false]);
		expect(log).toEqual(['"f" input-change', "open input-change", "close escape-key"]);
	});

	it("make the shown text the value once Enter takes it, or once the user types on in it", async () => {
		const { log, desktop } = await drawDesktop({ mode: "both" });
		await desktop.type("f");
		await desktop.press("ArrowDown");
		await desktop.type("s");
		expect([typed(), log.at(-1), items()]).toEqual(["features", '"features" input-change', []]);
		await type("f");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["feature", false]);
		expect(log).toContain('"feature" item-press');
	});

	it("complete the text as the user types with `autoHighlight`, but not under the mouse", async () => {
		const { desktop } = await drawDesktop({ mode: "both", autoHighlight: true });
		await desktop.type("f");
		expect([typed(), highlighted()]).toEqual(["feature", ["feature"]]);
		await desktop.hover(byId("fix"));
		expect([highlighted(), typed()]).toEqual([["fix"], "feature"]);
	});

	it("show nothing of an item in a read-only autocomplete", async () => {
		const { desktop } = await drawDesktop({ mode: "both", readOnly: true, defaultValue: "f" });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowDown");
		expect([highlighted(), typed()]).toEqual([["feature"], "f"]);
	});

	it("give the typed text back once the app makes it read-only", async () => {
		const { desktop, rerender } = await drawDesktop({ mode: "both" });
		await desktop.type("f");
		await desktop.press("ArrowDown");
		expect(typed()).toBe("feature");
		await rerender({ readOnly: true });
		expect(typed()).toBe("f");
	});

	it("start the list from the top as something is typed, though they filter nothing", async () => {
		const { desktop } = await drawDesktop({ mode: "none" });
		const scrolls = vi.fn();
		hostApp.answer("scrollTo", scrolls);
		await desktop.type("fi");
		expect(scrolls).toHaveBeenCalled();
	});
});

describe("Autocomplete's keys", () => {
	it("open it with an arrow, on nothing at first, then on the first and the last item", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await later();
		expect([isShown("popup"), highlighted()]).toEqual([true, []]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["feature"]);
		await desktop.press("ArrowUp");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["test"]);
	});

	it("move along the rows of a grid the way the app reads", async () => {
		const { desktop } = await drawDesktop({ grid: true, direction: "rtl", defaultOpen: true });
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowLeft");
		expect(highlighted()).toEqual(["fix"]);
		await desktop.press("ArrowRight");
		expect(highlighted()).toEqual(["feature"]);
	});

	it("empty a closed one with Escape", async () => {
		const { log, desktop } = await drawDesktop({ defaultValue: "own" });
		await desktop.press("Escape");
		expect([typed(), log[0]]).toEqual(["", '"" escape-key']);
	});

	it("take the highlighted item with Space while there is no text, which isn't typed", async () => {
		const { desktop } = await drawDesktop({ openOnInputClick: true });
		await desktop.click(byId("input"));
		await later();
		await desktop.press("ArrowDown");
		await desktop.type(" ");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["feature", false]);
	});

	it("choose nothing by a letter on the closed trigger", async () => {
		const { log, desktop } = await drawDesktop({ isInside: true });
		await desktop.press("f");
		await later();
		expect([log, byId("value").text]).toEqual([[], ""]);
	});
});

describe("Autocomplete's highlight", () => {
	it("is on the first item as soon as it opens with `always`, also once the text is gone", async () => {
		await drawPhone({ autoHighlight: "always", openOnInputClick: true });
		await tap("input");
		await later();
		expect(highlighted()).toEqual(["feature"]);
		await type("d");
		expect(highlighted()).toEqual(["docs"]);
		await type("");
		await later();
		expect(highlighted()).toEqual(["feature"]);
	});

	it.each([
		{ keepHighlight: true, left: ["fix"], next: ["docs"] },
		{ keepHighlight: false, left: [], next: ["feature"] },
	])("stays as the mouse leaves the list with `keepHighlight` $keepHighlight", async (props) => {
		const { desktop } = await drawDesktop({
			keepHighlight: props.keepHighlight,
			defaultOpen: true,
		});
		await later();
		await desktop.hover(byId("fix"));
		await desktop.hover(null);
		await later();
		expect(highlighted()).toEqual(props.left);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(props.next);
	});

	it("tells the app of an item, why and where it is", async () => {
		const told: unknown[] = [];
		const { desktop } = await drawDesktop({
			defaultOpen: true,
			onItemHighlighted: (tag, { reason, index }) => void told.push([tag, reason, index]),
		});
		await later();
		await desktop.press("ArrowDown");
		await desktop.hover(byId("docs"));
		expect(told).toEqual([
			["feature", "keyboard", 0],
			["docs", "pointer", 2],
		]);
	});
});

describe("Autocomplete with its value from the app", () => {
	it("shows what the app writes, which ends a completion", async () => {
		const { api, desktop } = await drawDesktop({ isOwned: true, mode: "both" });
		await desktop.type("f");
		await desktop.press("ArrowDown");
		expect(typed()).toBe("feature");
		api.write("d");
		await later();
		expect([typed(), items()]).toEqual(["d", ["docs"]]);
		api.write(null);
		await later();
		expect(typed()).toBe("");
	});

	it("keeps the app's text when it refuses another", async () => {
		await drawPhone({
			isOwned: true,
			onValueChange: (next, details) => {
				if (next.length > 1) {
					details.cancel();
				}
			},
		});
		await type("fi");
		await later();
		expect([typed(), items()]).toEqual(["f", ["feature", "fix"]]);
	});

	it("closes and goes through its root's functions", async () => {
		const { log, api } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});
		api.root.close();
		await later();
		expect([log, isShown("popup")]).toEqual([["close imperative-action"], true]);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
	});
});

describe("Autocomplete of objects", () => {
	it("fills in the label or the value they have, or what `itemToStringValue` says", async () => {
		const name = (tag: { label?: string; name?: string }) => tag.label ?? tag.name ?? "";
		const first = await drawPhone({
			items: [
				{ label: "Bug", value: "b" },
				{ label: "Docs", value: "d" },
			],
			toName: name as never,
		});
		await type("bu");
		await tap("Bug");
		await later();
		expect(typed()).toBe("Bug");
		first.unmount();
		await drawPhone({
			items: [{ name: "Bug" }, { name: "Docs" }],
			toName: name as never,
			itemToStringValue: (tag) => (tag as { name: string }).name,
		});
		await type("do");
		await tap("Docs");
		await later();
		expect(typed()).toBe("Docs");
	});
});
