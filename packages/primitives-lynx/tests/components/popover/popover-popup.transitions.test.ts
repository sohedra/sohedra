import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	tap,
	tapOutside,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** The states of its transition an element has been in since. */
function followStates() {
	const seen: string[] = [];
	return {
		seen,
		class: ({ transitionStatus }: { transitionStatus?: string | undefined }) => {
			seen.push(transitionStatus ?? "settled");
			return "popup";
		},
	};
}
const instantOf = (id: string) => classesOf(id).filter((name) => name.startsWith("ui-instant"));

describe("Popover's transitions", () => {
	it("start from a style of their own on the popup and the backdrop, and end with one", async () => {
		const [popup, backdrop] = [followStates(), followStates()];
		await drawPhone({
			hasBackdrop: true,
			popup: { class: popup.class },
			backdrop: { class: backdrop.class },
		});
		await tap("trigger");
		for (const { seen } of [popup, backdrop]) {
			expect([seen[0], seen.at(-1)]).toEqual(["starting", "settled"]);
		}
		startTransitions();
		await tap("backdrop");
		for (const id of ["popup", "backdrop"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(["ui-closed", "ui-ending-style"]));
		}
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("don't run in for a popover that is open from the start", async () => {
		const popup = followStates();
		await drawPhone({ defaultOpen: true, popup: { class: popup.class } });
		expect(popup.seen).not.toContain("starting");
	});

	it("run for a tap that opens and one that closes", async () => {
		await drawPhone();
		await tap("trigger");
		expect(instantOf("popup")).toEqual([]);
		startTransitions();
		await tapOutside();
		expect([instantOf("popup"), instantOf("positioner")]).toEqual([[], []]);
	});

	it("are skipped as a key opens it and Escape closes it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		expect([instantOf("popup"), instantOf("positioner")]).toEqual([
			["ui-instant-click"],
			["ui-instant-click"],
		]);
		await later();
		startTransitions();
		await desktop.press("Escape");
		expect([classesOf("popup").includes("ui-closed"), instantOf("popup")]).toEqual([
			true,
			["ui-instant-dismiss"],
		]);
	});

	it("are skipped for Back on a phone", async () => {
		await drawPhone();
		await tap("trigger");
		startTransitions();
		await goBack();
		expect(instantOf("popup")).toEqual(["ui-instant-dismiss"]);
	});

	it("are skipped as the focus leaves the popup", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		startTransitions();
		await desktop.focus(byId("save"));
		await later();
		expect([classesOf("popup").includes("ui-closed"), instantOf("popup")]).toEqual([
			true,
			["ui-instant-focus"],
		]);
	});
});
