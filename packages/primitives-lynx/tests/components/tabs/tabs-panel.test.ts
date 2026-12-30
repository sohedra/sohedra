import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, classesOf, isShown, tap } from "../../kit/kit-screen.js";
import { drawPhone, panels } from "../../kit/kit-tabs.js";

/** The panels there are, also those that the user doesn't see. */
const mounted = () =>
	byId("root")
		.children.slice(1)
		.map((panel) => String(panel.attribute("data-testid")).replace(" panel", ""));

describe("Tabs.Panel", () => {
	it("is on the page only while its tab is active", async () => {
		await drawPhone();
		expect(mounted()).toEqual(["home"]);
		await tap("mail");
		expect([mounted(), byId("mail panel").text]).toEqual([["mail"], "About mail"]);
	});

	it("leaves at once, also while Lynx hasn't said whether it animates", async () => {
		await drawPhone();
		hostApp.answer("boundingClientRect", () => new Promise(() => {}));
		await tap("mail");
		expect(mounted()).toEqual(["mail"]);
	});

	it("stays on the page with `keepMounted`, not seen, whatever the app's style says", async () => {
		const panel = { keepMounted: true, style: "display: flex" };
		await drawPhone({ panel });
		const home = byId("home panel");
		expect([mounted(), panels()]).toEqual([["home", "news", "mail", "help"], ["home"]]);
		await tap("mail");
		expect(panels()).toEqual(["mail"]);
		expect(home).toHaveStyle({ display: "none" });
		expect(home.attribute("class")).toContain("ui-hidden");
		expect(classesOf("mail panel")).not.toContain("ui-hidden");
		await tap("home");
		expect(byId("home panel")).toBe(home);
		expect(home).toHaveStyle({ display: "flex" });
	});

	it("says that it comes in, for a transition", async () => {
		const seen: unknown[] = [];
		await drawPhone({
			defaultValue: "home",
			panel: {
				class: ({ transitionStatus }) => {
					seen.push(transitionStatus);
					return "panel";
				},
			},
		});
		seen.length = 0;
		await tap("mail");
		expect(seen).toContain("starting");
		expect(seen.at(-1)).toBeUndefined();
		expect(classesOf("mail panel")).not.toContain("ui-starting-style");
	});

	it("is kept or dropped as the app says from then on", async () => {
		const { rerender } = await drawPhone();
		await rerender({ panel: { keepMounted: true } });
		expect(mounted()).toHaveLength(4);
		await rerender({ panel: { keepMounted: false } });
		expect(mounted()).toEqual(["home"]);
		expect(isShown("home panel")).toBe(true);
	});
});
