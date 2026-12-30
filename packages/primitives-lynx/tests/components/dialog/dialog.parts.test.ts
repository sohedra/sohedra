import { fireEvent, render, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { byId, classesOf, drawPhone, isShown, tap } from "../../kit/kit-dialog.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { startLayout, swipe } from "../../kit/kit-slider.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DialogOfApp from "./fixtures/dialog-of-app.svelte";

holdTimers();

async function draw(platform: "Android" | "macOS" = "Android") {
	const log: string[] = [];
	const page = await render(DialogOfApp, { systemInfo: { platform }, props: { log } });
	startLayout();
	return { log, ...page };
}

describe("Dialog's parts", () => {
	it("say whether the dialog is open", async () => {
		await drawPhone();
		await tap("trigger");
		const parts = ["backdrop", "viewport", "popup"];
		expect(parts.filter((id) => classesOf(id).includes("ui-open"))).toEqual(parts);
		startTransitions();
		await tap("close");
		expect(parts.filter((id) => classesOf(id).includes("ui-closed"))).toEqual(parts);
		expect(parts.filter((id) => classesOf(id).includes("ui-open"))).toEqual([]);
	});

	it("run the app's own handlers beside the dialog's", async () => {
		const heard: string[] = [];
		const hears = (name: string) => () => void heard.push(name);
		await drawPhone({
			trigger: { ontap: hears("trigger"), onlayoutchange: hears("layout") },
			viewport: { ontap: hears("viewport") },
			popup: { ontap: hears("popup"), ontransitionend: hears("transition") },
			close: { ontap: hears("close") },
		});
		await fireEvent.layout(byId("trigger"), { left: 0, top: 0, width: 80, height: 48 });
		await tap("trigger");
		startTransitions();
		await tap("close");
		await fireEvent(byId("popup"), "transitionend");
		expect(heard).toEqual(["layout", "trigger", "close", "popup", "viewport", "transition"]);
		expect(isShown("popup")).toBe(false);
	});
});

describe("An app's own dialog", () => {
	it("opens from the app's button, which knows its state, and closes from a cross", async () => {
		const { log } = await draw();
		expect(byId("trigger").text).toBe("Edit the profile▼");
		await tap("trigger");
		expect(byId("trigger").text).toBe("Edit the profile▲");
		await tap("cross");
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "close close-press"]);
	});

	it("opens and closes with one key each on a desktop", async () => {
		const { log } = await draw("macOS");
		const desktop = startDesktop();
		for (const id of ["trigger", "cross"]) {
			await desktop.focus(byId(id));
			await desktop.press("Enter");
			await later();
		}
		expect(log).toEqual(["open trigger-press", "close close-press"]);
		expect(desktop.focused).toBe("trigger");
	});

	it.each(["Android", "macOS"] as const)(
		"lets a button in Close hear its press once on %s",
		async (platform) => {
			const { log } = await draw(platform);
			await tap("trigger");
			log.length = 0;
			if (platform === "Android") {
				await tap("help");
			} else {
				await startDesktop().click(byId("help"));
			}
			expect(log).toEqual(["help", "close close-press"]);
		},
	);

	it("saves what the user filled in, and closes", async () => {
		const { log } = await draw();
		await tap("trigger");
		await tap("save");
		expect([isShown("popup"), byId("error").text]).toEqual([true, "Write a name"]);
		await userEvent.type(byId("name"), "Ada");
		await tap("public");
		expect(classesOf("public")).toContain("ui-checked");
		await tap("save");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", 'saved {"name":"Ada"}']);
	});

	it("stays open for a finger on its slider", async () => {
		await draw();
		await tap("trigger");
		await swipe([20, 60]);
		await later();
		expect([byId("shown").text, isShown("popup")]).toEqual(["60", true]);
	});

	it("leaves the arrows, Enter and what is typed to its controls", async () => {
		const { log } = await draw("macOS");
		const desktop = startDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.focus(byId("thumb-0"));
		await desktop.press("ArrowRight");
		expect(byId("shown").text).toBe("21");
		await desktop.focus(byId("name"));
		await desktop.type("Ada ");
		expect(byId("name").text).toBe("Ada ");
		await desktop.press("Enter");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.at(-1)).toBe('saved {"name":"Ada "}');
	});
});
