import type { InputRenderable, KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

/** How the kitty protocol tells the first of a held key from its repeats. */
const HELD = [1, 2, 2];

type App = Awaited<ReturnType<typeof drawCombobox>>;
const withSend = (combobox: App) => ({
	...combobox,
	/** All that the terminal sends at once. */
	send: (raw: string) =>
		combobox.act(() => combobox.setup.renderer.stdin.emit("data", Buffer.from(raw))),
});

/** The combobox with focus on its input, in or beside its popup, and where the caret is in it. */
async function drawFocused(props: AppProps = {}) {
	const combobox = withSend(await drawCombobox(props));
	await combobox.focus(props.inside ? "trigger" : "input");
	if (props.inside) {
		await combobox.press("Enter");
	}
	return {
		...combobox,
		caret: () => (combobox.find("input") as InputRenderable).cursorOffset,
	};
}

describe("Combobox.Input", () => {
	describe("Enter", () => {
		it("chooses the highlighted item, runs its press handler once and leaves focus here", async () => {
			const pressed: string[] = [];
			const { log, press, text, names, focused } = await drawFocused({
				itemProps: (name) => ({ onPress: () => void pressed.push(name) }),
			});
			await press("Down");
			await press("Enter");
			expect(pressed).toEqual(["Apple"]);
			expect(text()).toBe("Apple");
			expect(names()).toBeNull();
			expect(focused()).toBe("input");
			expect(log).toEqual(["true:list-navigation", '"Apple":item-press', "false:item-press"]);
		});

		it("closes a list without a highlight, and chooses nothing", async () => {
			const { log, type, press, names } = await drawFocused();
			await type("b");
			await press("Enter");
			expect(names()).toBeNull();
			expect(log).toEqual(["true:input-change", "false:none"]);
		});

		it("chooses once however long it is held, and goes on to submit no form", async () => {
			const submitted: string[] = [];
			const { log, press, send } = await drawFocused({
				root: { multiple: true },
				input: { onSubmit: () => void submitted.push("form") },
			});
			await press("Down");
			for (const kind of HELD) {
				await send(`\x1b[13;1:${kind}u`);
			}
			expect(log).toEqual(["true:list-navigation", '["Apple"]:item-press']);
			await press("Escape");
			await send("\x1b[13;1:2u");
			expect(submitted).toEqual([]);
			await press("Enter");
			expect(submitted).toEqual(["form"]);
		});

		it("held down on the trigger opens the popup, and leaves it open", async () => {
			const { log, focus, send, names } = await drawCombobox({ inside: true }).then(withSend);
			await focus("trigger");
			for (const kind of HELD) {
				await send(`\x1b[13;1:${kind}u`);
			}
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});
	});

	describe("a Space", () => {
		it("chooses the highlighted item while the input is empty", async () => {
			const { log, press, text } = await drawFocused({ inside: true, root: { multiple: true } });
			await press("Down");
			await press("Space");
			expect(text()).toBe("");
			expect(log.slice(1)).toEqual(['["Apple"]:item-press']);
		});

		it("does nothing in the empty input without a highlight", async () => {
			const { log, press, text, names } = await drawFocused({ inside: true });
			await press("Space");
			expect(text()).toBe("");
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("is typed into a text, also with a highlight, and into the empty input of a closed list", async () => {
			const { log, type, press, text } = await drawFocused({ items: ["Red apple", "Red pear"] });
			await press("Space");
			expect(text()).toBe(" ");
			await press("Back");
			await type("red");
			await press("Down");
			await press("Space");
			expect(text()).toBe("red ");
			expect(log.filter((entry) => entry.includes("item-press"))).toEqual([]);
		});
	});

	describe("Home and End", () => {
		it("move the caret in the text, not the highlight, beside the popup", async () => {
			const { type, press, caret, highlighted } = await drawFocused();
			await type("an");
			await press("Down");
			await press("Home");
			expect(caret()).toBe(0);
			await press("End");
			expect(caret()).toBe(2);
			expect(highlighted()).toEqual(["Banana"]);
		});

		it("go to the ends of the list in the popup", async () => {
			const { press, highlighted } = await drawFocused({ inside: true });
			await press("End");
			expect(highlighted()).toEqual(["Cherry"]);
			await press("Home");
			expect(highlighted()).toEqual(["Apple"]);
		});
	});

	it("leaves the left and right arrows to the text while the list is open", async () => {
		const { type, press, caret, highlighted } = await drawFocused();
		await type("an");
		await press("Down");
		await press("Left");
		expect(caret()).toBe(1);
		await press("Right");
		expect(caret()).toBe(2);
		expect(highlighted()).toEqual(["Banana"]);
	});

	it("follows keys that come all at once", async () => {
		const { log, send, names, text } = await drawFocused();
		await send("an\x1b[B\r");
		expect(names()).toBeNull();
		expect(text()).toBe("Banana");
		expect(log).toEqual(["true:input-change", '"Banana":item-press', "false:item-press"]);
	});

	it("runs the app's own key handler first, which can keep a key from it", async () => {
		const heard: string[] = [];
		const { log, press, type, names, text } = await drawFocused({
			input: {
				onKeyDown: (event: SohedraEvent<KeyEvent>) => {
					heard.push(event.name);
					if (event.name === "down") {
						event.preventSohedraHandler();
					}
				},
			},
		});
		await press("Down");
		expect(names()).toBeNull();
		await type("a");
		expect(text()).toBe("a");
		expect(heard).toEqual(["down", "a"]);
		expect(log).toEqual(["true:input-change"]);
	});

	it("takes a text longer than a terminal's input does by itself", async () => {
		const { keys, act, text } = await drawFocused();
		const long = "a".repeat(5000);
		await act(() => keys.pasteBracketedText(long));
		expect(text()).toBe(long);
	});

	describe("while it is disabled alone", () => {
		it("takes no focus, no text and no click, and says so", async () => {
			const { log, click, press, focus, focused, type, props, act } = await drawCombobox({
				input: { disabled: true },
			});
			await click("input");
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("after");
			await focus("input");
			await type("a");
			expect(log).toEqual([]);
			props.input = {};
			await act();
			await focus("input");
			await type("a");
			expect(log).toEqual(["true:input-change"]);
		});

		it("lets go of the focus it had", async () => {
			const { props, act, type, focused, text } = await drawFocused();
			props.input = { disabled: true };
			await act();
			await type("a");
			expect(focused()).toBeNull();
			expect(text()).toBe("");
		});
	});
});
