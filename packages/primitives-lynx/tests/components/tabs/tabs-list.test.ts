import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { tap } from "../../kit/kit-screen.js";
import { drawPhone, layOut, type TabsPageProps } from "../../kit/kit-tabs.js";

/** Draws the tabs, 100 wide each in a list of 250, and gives those that Lynx is asked to scroll to. */
async function drawNarrow(props: TabsPageProps) {
	const shown: unknown[] = [];
	await drawPhone(props);
	hostApp.answer("scrollIntoView", (_params, tab) => {
		shown.push(tab.attribute("data-testid"));
	});
	await layOut({ left: 10, top: 0, width: 250, height: 40 });
	return shown;
}

describe("Tabs in a list that scrolls", () => {
	it("start with the active one in view, and stay where the user left them", async () => {
		const shown = await drawNarrow({ defaultValue: "help", isListScrolling: true });
		expect(shown).toEqual(["help"]);
		await tap("mail");
		await layOut({ left: 10, top: 0, width: 250, height: 44 });
		expect(shown).toEqual(["help"]);
	});

	it.each<{ what: string; props: TabsPageProps }>([
		{ what: "it is in view already", props: { defaultValue: "home", isListScrolling: true } },
		{ what: "none is active", props: { defaultValue: null, isListScrolling: true } },
		{ what: "only the page scrolls", props: { defaultValue: "help" } },
	])("aren't scrolled when $what", async ({ props }) => {
		const shown = await drawNarrow(props);
		await tap("help");
		expect(shown).toEqual([]);
	});
});
