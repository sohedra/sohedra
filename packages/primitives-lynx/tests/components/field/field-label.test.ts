import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it } from "vitest";

import { byId, classesOf, tap } from "../../kit/kit-field.js";
import { focusMoved, startDesktop, startPhone } from "../../kit/kit-focus.js";
import FieldLabels, { type Shown } from "./fixtures/field-labels.svelte";

afterEach(focusMoved);

const isOn = (id: string) => classesOf(id).includes("ui-checked");

async function draw(shown: readonly Shown[], props: object = {}, platform = "Android") {
	return await render(FieldLabels, {
		systemInfo: { platform: platform as "Android" },
		props: { shown, ...props },
	});
}

describe("A press on Field.Label", () => {
	it("opens a phone's keyboard for its text field, and gives it a desktop's focus", async () => {
		const { unmount } = await draw(["input"]);
		const phone = startPhone();
		await phone.tap(byId("words"));
		expect(phone.moves).toEqual(["keyboard:input"]);
		unmount();
		await draw(["input"], {}, "macOS");
		const desktop = startDesktop();
		await desktop.click(byId("words"));
		expect(desktop.focused).toBe("input");
	});

	it.each(["switch", "checkbox"] as const)(
		"presses its %s once, whether that is in it or beside it",
		async (control) => {
			for (const isWrapping of [true, false]) {
				const { unmount } = await draw([control], { isWrapping });
				await tap("words");
				expect(isOn(control)).toBe(true);
				await tap(control);
				expect(isOn(control)).toBe(false);
				unmount();
			}
		},
	);

	it("leaves a press on what is in it to that: a button, the app's own text field, its control", async () => {
		await draw(["input"], { isWrapping: true });
		const phone = startPhone();
		await phone.tap(byId("help"));
		await phone.tap(byId("own"));
		await phone.tap(byId("input"));
		expect(phone.moves).toEqual([]);
		expect(byId("help").text).toBe("Asked 1 times");
	});

	it.each(["input", "switch", "checkbox"] as const)(
		"does nothing for a disabled %s",
		async (id) => {
			await draw([id], { isOff: true });
			const phone = startPhone();
			await phone.tap(byId("words"));
			expect([phone.moves, classesOf(id).includes("ui-checked")]).toEqual([[], false]);
		},
	);

	it("does nothing once the app's own handler stops it", async () => {
		const ontap = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		await draw(["switch"], { label: { ontap } });
		await tap("words");
		expect(isOn("switch")).toBe(false);
	});

	it("does nothing without a control", async () => {
		await draw([]);
		const phone = startPhone();
		await phone.tap(byId("words"));
		expect(phone.moves).toEqual([]);
	});
});

describe("The control that Field.Label belongs to", () => {
	it("is the first of several, and the one left once that goes", async () => {
		const { rerender } = await draw(["input", "second input"]);
		const phone = startPhone();
		await phone.tap(byId("words"));
		await rerender({ shown: ["second input"] });
		await phone.tap(byId("words"));
		expect(phone.moves).toEqual(["keyboard:input", "keyboard:second input"]);
	});

	it("is the one that takes another's place", async () => {
		const { rerender } = await draw(["input"]);
		await rerender({ shown: ["switch"] });
		await tap("words");
		expect(isOn("switch")).toBe(true);
	});
});
