import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, classesOf, goBack, isShown, tap } from "../../kit/kit-drawer.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DrawerDetached from "./fixtures/drawer-detached.svelte";

holdTimers();

const openTriggers = () =>
	["notes", "plan"].filter((id) => classesOf(id).includes("ui-popup-open"));

describe("Triggers away from their drawer", () => {
	it("open the one drawer with their own payload", async () => {
		await render(DrawerDetached);
		await tap("notes");
		expect([byId("file").text, openTriggers()]).toEqual(["notes.md", ["notes"]]);
		await goBack();
		await later();
		await tap("plan");
		expect([byId("file").text, openTriggers()]).toEqual(["plan.md", ["plan"]]);
	});

	it("are found by the handle, which knows whether the drawer is open", async () => {
		const log: string[] = [];
		await render(DrawerDetached, { props: { log } });
		await tap("ask");
		await tap("other");
		expect([byId("file").text, openTriggers()]).toEqual(["plan.md", ["plan"]]);
		await tap("ask");
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["closed", "open"]);
	});
});
