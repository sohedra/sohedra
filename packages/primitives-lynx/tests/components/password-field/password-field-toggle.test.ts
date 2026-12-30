import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	edit,
	isRevealed,
	isShown,
	password,
	tap,
} from "../../kit/kit-password-field.js";

describe("A password's toggle", () => {
	it("reveals and hides what is typed", async () => {
		const { log } = await drawPhone();
		await edit("hunter2");
		expect(isRevealed()).toBe(false);
		await tap("toggle");
		expect(isRevealed()).toBe(true);
		expect(password()).toBe("hunter2");
		await tap("toggle");
		expect(isRevealed()).toBe(false);
		expect(log).toEqual(["typed 7", "reveal none", "hide none"]);
	});

	it("leaves the keyboard open and the user in the input", async () => {
		const { phone } = await drawPhone();
		await phone.tap(byId("input"));
		await phone.tap(byId("toggle"));
		expect(phone.keyboard).toBe("input");
		expect(phone.moves).toEqual([]);
	});

	it("leaves a desktop's user in the input too, and is pressed by its keys", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("toggle"));
		expect([isRevealed(), desktop.focused]).toEqual([true, "input"]);
		await desktop.focus(byId("toggle"));
		await desktop.press("Enter");
		expect(isRevealed()).toBe(false);
		await desktop.press(" ");
		expect([isRevealed(), desktop.focused]).toEqual([true, "toggle"]);
	});

	it("gives the app the press and the toggle", async () => {
		const told: unknown[] = [];
		await drawPhone({
			onRevealedChange: (_, { event, trigger }) =>
				void told.push((event as { type: string }).type, trigger?.tag),
		});
		await tap("toggle");
		expect(told).toEqual(["tap", "view"]);
	});

	it("changes nothing that the app refuses, or only tells of it where the app doesn't store it", async () => {
		const { log, rerender } = await drawPhone({
			onRevealedChange: (_, details) => details.cancel(),
		});
		await tap("toggle");
		expect(isRevealed()).toBe(false);
		await rerender({ onRevealedChange: undefined, isRefused: true, revealed: false });
		await tap("toggle");
		expect(isRevealed()).toBe(false);
		expect(log).toEqual(["reveal none", "reveal none"]);
	});

	it.each([
		{ what: "alone", props: { toggle: { disabled: true } }, isInputOff: false },
		{ what: "with the password", props: { disabled: true }, isInputOff: true },
		{ what: "with the field", props: { field: { disabled: true } }, isInputOff: true },
		{ what: "with the fieldset", props: { isGroupOff: true }, isInputOff: true },
	])("does nothing while it is off $what", async ({ props, isInputOff }) => {
		await drawPhone(props);
		await tap("toggle");
		expect(isRevealed()).toBe(false);
		expect(classesOf("toggle")).toContain("ui-disabled");
		expect(byId("toggle").attribute("accessibility-traits")).toBe("button,disabled");
		expect(byId("input").attribute("disabled")).toBe(isInputOff);
		expect(classesOf("group").includes("ui-disabled")).toBe(isInputOff);
	});

	it("is the app's where it says so", async () => {
		await drawPhone({
			toggle: { ontap: (event: SohedraEvent<object>) => event.preventSohedraHandler() },
		});
		await tap("toggle");
		expect(isRevealed()).toBe(false);
	});

	it("tells a screen reader its name, and that it is on", async () => {
		await drawPhone();
		const traits = () => byId("toggle").attribute("accessibility-traits");
		expect(byId("toggle").attribute("accessibility-label")).toBe("Show password");
		expect(traits()).toBe("button");
		await tap("toggle");
		expect(traits()).toBe("button,selected");
	});
});

describe("A password's icons", () => {
	const icons = () => ["closed-eye", "open-eye", "eye"].filter((id) => isShown(id));

	it("follow what is shown, and one without a match stays", async () => {
		await drawPhone();
		expect(icons()).toEqual(["closed-eye", "eye"]);
		await tap("toggle");
		expect(icons()).toEqual(["open-eye", "eye"]);
		expect(classesOf("eye")).toContain("ui-revealed");
		expect(byId("eye").attribute("accessibility-element")).toBe(false);
	});

	it("animate out before they go", async () => {
		await drawPhone();
		startTransitions();
		await tap("toggle");
		expect(classesOf("closed-eye")).toContain("ui-ending-style");
		await fireEvent(byId("closed-eye"), "transitionend");
		expect(icons()).toEqual(["open-eye", "eye"]);
	});

	it("say that they are off with their toggle", async () => {
		await drawPhone({ toggle: { disabled: true } });
		expect(classesOf("eye")).toContain("ui-disabled");
	});
});
