// useButton on Lynx: a tap, Enter and Space press the element, the user's ontap before the part's;
// a disabled one hears no press, and takes keyboard focus only when it is asked to.
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { lynxPlatform } from "../../../src/foundation/kernel/index.js";
import ButtonNested from "./fixtures/button-nested.svelte";
import ButtonPress from "./fixtures/button-press.svelte";

/** Where a keyboard reaches the page. */
const systemInfo = { platform: "macOS" } as const;

const part = () => screen.getByTestId("part");
const press = (key: string) => fireEvent(part(), "keydown", { key });

describe("useButton", () => {
	it("gives a user's ontap the tap and the keys that press, before the part's own", async () => {
		const heard: string[] = [];
		const ontap = (event: { type: string }) => heard.push(`user ${event.type}`);
		await render(ButtonPress, { systemInfo, props: { heard, user: { ontap } } });
		await userEvent.tap(part());
		await press("Enter");
		await press(" ");
		await press("a");
		const pressed = ["user keydown", "own keydown"];
		expect(heard).toEqual(["user tap", "own tap", ...pressed, ...pressed]);
	});

	it("leaves a key to the element in it that has the focus", async () => {
		const heard: string[] = [];
		await render(ButtonPress, { systemInfo, props: { heard, hasField: true } });
		await fireEvent(screen.getByTestId("field"), "keydown", { key: "Enter" });
		expect(heard).toEqual([]);
	});

	it("doesn't press on a key whose handler skips Sohedra's", async () => {
		const heard: string[] = [];
		const onkeydown = (event: SohedraEvent<object>) => event.preventSohedraHandler();
		await render(ButtonPress, { systemInfo, props: { heard, user: { onkeydown } } });
		await press("Enter");
		expect(heard).toEqual([]);
	});

	it("hears no press while disabled, the user's handler neither", async () => {
		const heard: string[] = [];
		const hear = () => void heard.push("user");
		const user = { ontap: hear, oncatchtap: hear, onlongpress: hear };
		await render(ButtonPress, { systemInfo, props: { heard, disabled: true, user } });
		await userEvent.tap(part());
		await userEvent.longPress(part());
		await press("Enter");
		expect(heard).toEqual([]);
	});

	it("takes keyboard focus, while disabled only when asked to", async () => {
		const { rerender } = await render(ButtonPress, { systemInfo });
		expect(part().attribute("focusable")).toBe(true);
		await rerender({ disabled: true });
		expect(part().attribute("focusable")).toBe(false);
		await rerender({ focusableWhenDisabled: true });
		expect(part().attribute("focusable")).toBe(true);
	});

	it("takes no focus while disabled, whatever the app's focusable says", async () => {
		const props = { disabled: true, user: { focusable: true } };
		const { rerender } = await render(ButtonPress, { systemInfo, props });
		expect(part().attribute("focusable")).toBe(false);
		await rerender({ disabled: false });
		expect(part().attribute("focusable")).toBe(true);
	});

	it("listens for no key on a phone, which sends none, and still takes a tap", async () => {
		const heard: string[] = [];
		await render(ButtonPress, { props: { heard } });
		expect(part().attribute("focusable")).toBeUndefined();
		await press("Enter");
		await userEvent.tap(part());
		expect(heard).toEqual(["own tap"]);
	});

	it("hears no tap while disabled on a phone", async () => {
		const heard: string[] = [];
		await render(ButtonPress, { props: { heard, disabled: true } });
		await userEvent.tap(part());
		expect(heard).toEqual([]);
	});

	it("tells assistive technology its role and states, over what the user wrote", async () => {
		const user = { "accessibility-traits": "image", "accessibility-element": false };
		const { rerender } = await render(ButtonPress, {
			props: { user, selected: false, disabled: false },
		});
		const traits = () => part().attribute("accessibility-traits");
		expect(part().attribute("accessibility-element")).toBe(true);
		expect(traits()).toBe("button");
		await rerender({ selected: true });
		expect(traits()).toBe("button,selected");
		await rerender({ disabled: true });
		expect(traits()).toBe("button,selected,disabled");
		await rerender({ selected: false });
		expect(traits()).toBe("button,disabled");
	});

	it("presses once while a key is held", async () => {
		const heard: string[] = [];
		await render(ButtonPress, { systemInfo, props: { heard } });
		await press(" ");
		await fireEvent(part(), "keydown", { key: " ", repeat: true });
		expect(heard).toEqual(["own keydown"]);
	});

	it("records the focus of its element", async () => {
		await render(ButtonPress, { systemInfo });
		await fireEvent(part(), "focus");
		expect(lynxPlatform.focus.record.element).not.toBeNull();
		await fireEvent(part(), "blur");
		expect(lynxPlatform.focus.record.element).toBeNull();
	});

	it("presses both parts once when one is rendered as the other", async () => {
		const changes: string[] = [];
		await render(ButtonNested, { systemInfo, props: { changes } });
		await fireEvent(screen.getByTestId("both"), "keydown", { key: "Enter" });
		expect(changes).toEqual(["popover true", "switch true"]);
		await userEvent.tap(screen.getByTestId("both"));
		expect(changes.slice(2)).toEqual(["popover false", "switch false"]);
	});
});
