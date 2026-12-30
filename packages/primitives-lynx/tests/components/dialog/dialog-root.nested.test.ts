import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	goBack,
	isShown,
	overlayOf,
	tap,
	tapCover,
} from "../../kit/kit-dialog.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DialogInPopover from "./fixtures/dialog-in-popover.svelte";
import DialogNested from "./fixtures/dialog-nested.svelte";

holdTimers();

/** The settings dialog, which is open, and what its app heard. */
async function draw(
	props: Partial<ComponentProps<typeof DialogNested>> = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(DialogNested, { systemInfo: { platform }, props: { log, ...props } });
	await later();
	return { log, ...page };
}
const count = (id = "popup") => byId(id).style("--nested-dialogs");
const isMarked = (id: string) => classesOf(id).includes("ui-nested-dialog-open");
/** Presses Escape the way a desktop does, which first asks the overlay on top to close. */
async function escape(top: string) {
	await fireEvent(overlayOf(top), "onRequestClose");
	await startDesktop().press("Escape");
	await later();
}

const CHILDREN = [
	{ kind: "dialog", opener: "more", popup: "inner popup", name: "inner" },
	{ kind: "alert dialog", opener: "leave", popup: "alert popup", name: "alert" },
	{ kind: "popover", opener: "popover", popup: "popover popup", name: "popover" },
	{ kind: "menu", opener: "menu", popup: "menu popup", name: "menu" },
	{ kind: "select", opener: "select", popup: "select popup", name: "select" },
] as const;

describe("Dialog around another popup", () => {
	it.each(CHILDREN)("stays open on the Back that closes the $kind in it", async (child) => {
		const { log } = await draw();
		await tap(child.opener);
		expect(isShown(child.popup)).toBe(true);
		log.length = 0;
		await goBack(child.popup);
		await later();
		expect([isShown(child.popup), isShown("popup")]).toEqual([false, true]);
		expect(log).toEqual([`${child.name} close escape-key`]);
		await goBack();
		expect(log.at(-1)).toBe("outer close escape-key");
	});

	it.each(CHILDREN)("stays open on the Escape that closes the $kind in it", async (child) => {
		const { log } = await draw({}, "macOS");
		await startDesktop().click(byId(child.opener));
		await later();
		log.length = 0;
		await escape(child.popup);
		expect(log).toEqual([`${child.name} close escape-key`]);
		await escape("popup");
		expect(log.at(-1)).toBe("outer close escape-key");
	});

	it("stays open on a swipe back on iOS, which asks the inner one several times", async () => {
		const { log } = await draw({}, "iOS");
		await tap("more");
		log.length = 0;
		const overlay = overlayOf("inner popup");
		await Promise.all([1, 2, 3].map(() => fireEvent(overlay, "onRequestClose")));
		expect(log).toEqual(["inner close escape-key"]);
	});

	it.each([
		{ kind: "dialog", opener: "more", closer: () => tapCover("inner portal"), told: "inner" },
		{ kind: "popover", opener: "popover", closer: () => tap("title"), told: "popover" },
	])("stays open on the tap outside that closes the $kind in it", async (child) => {
		const { log } = await draw();
		await tap(child.opener);
		log.length = 0;
		await child.closer();
		await later();
		expect(log).toEqual([`${child.told} close outside-press`]);
		await tap("backdrop");
		expect(log.at(-1)).toBe("outer close outside-press");
	});

	it("stays open on a tap in the inner popup, and on one that takes a menu's item", async () => {
		const { log } = await draw();
		await tap("popover");
		await tap("popover popup");
		await tap("menu");
		await tap("Copy");
		await later();
		expect(log.filter((entry) => entry.startsWith("outer"))).toEqual([]);
	});

	it("closes with the inner one when that lets the Back on", async () => {
		const { log } = await draw({
			onInnerOpenChange: (_open, details) => details.allowPropagation(),
		});
		await tap("more");
		log.length = 0;
		await goBack("inner popup");
		expect(log).toEqual(["inner close escape-key", "outer close escape-key"]);
	});

	it("keeps the inner one that refuses to close, and stays open", async () => {
		const { log } = await draw({
			onInnerOpenChange: (open, details) => {
				if (!open) {
					details.cancel();
				}
			},
		});
		await tap("more");
		log.length = 0;
		await goBack("inner popup");
		expect(log).toEqual(["inner close escape-key"]);
		expect([isShown("inner popup"), isShown("popup")]).toEqual([true, true]);
	});

	it("closes three on top of each other one at a time", async () => {
		const { log } = await draw();
		await tap("more");
		await tap("most");
		log.length = 0;
		for (const top of ["third popup", "inner popup", "popup"]) {
			await goBack(top);
			await later();
		}
		expect(log).toEqual([
			"third close escape-key",
			"inner close escape-key",
			"outer close escape-key",
		]);
	});

	it("takes the inner ones along as the app closes it, and opens without them", async () => {
		const { rerender } = await draw({ open: true });
		await tap("more");
		await rerender({ open: false });
		await later();
		expect([isShown("popup"), isShown("inner popup")]).toEqual([false, false]);
		await rerender({ open: true });
		await later();
		expect([isShown("popup"), isShown("inner popup"), count()]).toEqual([true, false, "0"]);
	});
});

describe("What a dialog says of those in it", () => {
	it("is how many are open, on each level", async () => {
		await draw();
		expect([count(), isMarked("popup")]).toEqual(["0", false]);
		await tap("more");
		expect([count(), count("inner popup")]).toEqual(["1", "0"]);
		await tap("most");
		expect([count(), count("inner popup"), count("third popup")]).toEqual(["2", "1", "0"]);
		expect(["popup", "inner popup", "third popup"].filter((id) => isMarked(id))).toEqual([
			"popup",
			"inner popup",
		]);
		await goBack("third popup");
		expect([count(), count("inner popup")]).toEqual(["1", "0"]);
	});

	it("counts an alert dialog, and no popover", async () => {
		await draw();
		await tap("popover");
		expect(count()).toBe("0");
		await goBack("popover popup");
		await tap("leave");
		expect(count()).toBe("1");
	});

	it("drops one as it begins to close, and one that the app takes away open", async () => {
		const { rerender } = await draw();
		await tap("more");
		startTransitions();
		await tap("inner close");
		expect(classesOf("inner popup")).toContain("ui-ending-style");
		expect([count(), isMarked("popup")]).toEqual(["0", false]);
		await tap("more");
		expect(count()).toBe("1");
		await rerender({ hasMore: false });
		expect(count()).toBe("0");
	});

	it("marks only the inner ones as nested", async () => {
		await draw();
		await tap("more");
		expect(classesOf("popup")).not.toContain("ui-nested");
		expect(classesOf("inner popup")).toContain("ui-nested");
	});
});

describe("Dialog.Backdrop of an inner dialog", () => {
	it("isn't drawn, as the outer one's is there", async () => {
		await draw();
		await tap("more");
		expect([isShown("backdrop"), isShown("inner backdrop")]).toEqual([true, false]);
	});

	it("is drawn with `forceRender`, and closes the inner dialog alone", async () => {
		const { log } = await draw({ forceRender: true });
		await tap("more");
		log.length = 0;
		await tap("inner backdrop");
		await later();
		expect(log).toEqual(["inner close outside-press"]);
	});
});

describe("Dialog in a popover", () => {
	it.each(["backdrop", "viewport"])("closes alone on a tap on its %s", async (id) => {
		const log: string[] = [];
		await render(DialogInPopover, { props: { log } });
		await tap("trigger");
		await tap("ask");
		log.length = 0;
		await tap(id);
		await later();
		expect(log).toEqual(["dialog close outside-press"]);
		expect(isShown("panel")).toBe(true);
	});

	it("closes alone on Back and on its Close", async () => {
		const log: string[] = [];
		await render(DialogInPopover, { props: { log } });
		await tap("trigger");
		await tap("ask");
		await goBack();
		await tap("ask");
		await tap("close");
		await later();
		expect(isShown("panel")).toBe(true);
		expect(log.filter((entry) => entry.startsWith("popover close"))).toEqual([]);
	});
});
