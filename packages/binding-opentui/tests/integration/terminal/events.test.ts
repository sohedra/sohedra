import { decodePasteBytes } from "@opentui/core";
import type { KeyEvent, PasteEvent } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { render } from "../../../src/index.ts";
import { start, testRenderer } from "../../helpers/app.ts";

const Listener = svelte`
	<script>
		import { onKey, onPaste, onSelection } from "../../../src/index.ts";
		let { onkey = () => {}, onpaste = () => {}, onselection = () => {}, release, oninput, onsubmit } = $props();
		onKey((key) => onkey(key), { release });
		onPaste((event) => onpaste(event));
		onSelection((selection) => onselection(selection));
	</script>
	<text>some text</text>
	<input focused onInput={oninput} onSubmit={onsubmit} />
`;

const Many = svelte`
	<script>
		import { onKey } from "../../../src/index.ts";
		let { handlers } = $props();
		for (const handler of handlers) onKey(handler);
	</script>
`;

/** Key a pressed, held and let go, as the Kitty keyboard protocol tells it. */
const KITTY_KEY = ["\x1b[97;1:1u", "\x1b[97;1:2u", "\x1b[97;1:3u"];

describe("onKey", () => {
	it.each([
		{ release: undefined, heard: ["press", "press again"] },
		{ release: true, heard: ["press", "press again", "release"] },
	])("hears a key that is held down, and with release its end ($release)", async (row) => {
		const setup = await createTestRenderer({ width: 20, height: 3, kittyKeyboard: true });
		onTestFinished(() => setup.dispose());
		const heard: string[] = [];
		const onkey = (key: KeyEvent): void => {
			heard.push(key.repeated ? `${key.eventType} again` : key.eventType);
		};
		const props = { onkey, release: row.release };
		const app = await render(Listener, { renderer: setup.renderer, props });
		for (const sequence of KITTY_KEY) {
			setup.renderer.stdin.emit("data", Buffer.from(sequence));
		}
		expect(heard).toEqual(row.heard);
		await app.unmount();
		setup.renderer.stdin.emit("data", Buffer.from(KITTY_KEY.join("")));
		expect(heard).toEqual(row.heard);
	});

	it("comes before the focused element, and can keep a key from it", async () => {
		const heard: string[] = [];
		const inputs: string[] = [];
		const app = await start(Listener, {
			onkey(key: KeyEvent) {
				heard.push(key.name);
				if (key.name === "a") {
					key.preventDefault();
				}
			},
			oninput: (value: string) => inputs.push(value),
		});
		await app.setup.mockInput.typeText("abc");
		expect(heard).toEqual(["a", "b", "c"]);
		expect(inputs).toEqual(["b", "bc"]);
	});

	it("keeps Enter from a focused input that would submit", async () => {
		let isKept = true;
		const onsubmit = vi.fn();
		const app = await start(Listener, {
			onkey(key: KeyEvent) {
				if (isKept && key.name === "return") {
					key.preventDefault();
				}
			},
			onsubmit,
		});
		app.setup.mockInput.pressEnter();
		expect(onsubmit).not.toHaveBeenCalled();
		isKept = false;
		app.setup.mockInput.pressEnter();
		expect(onsubmit).toHaveBeenCalledOnce();
	});

	it("takes one listener for all components, and never touches the emitter's limit", async () => {
		const { renderer, mockInput } = await testRenderer();
		const { keyInput } = renderer;
		keyInput.setMaxListeners(0);
		const before = keyInput.listenerCount("keypress");
		const onkey = vi.fn();
		const props = { handlers: Array.from({ length: 12 }, () => onkey) };
		const app = await render(Many, { renderer, props });
		mockInput.pressKey("a");
		expect(onkey).toHaveBeenCalledTimes(12);
		expect(keyInput.listenerCount("keypress")).toBe(before + 1);
		expect(keyInput.getMaxListeners()).toBe(0);
		await app.unmount();
		expect(keyInput.listenerCount("keypress")).toBe(before);
	});

	it("keeps the order when one of two components with the same handler goes", async () => {
		const heard: string[] = [];
		const same = (): void => void heard.push("same");
		const other = (): void => void heard.push("other");
		const { renderer, mockInput } = await testRenderer();
		await render(Many, { renderer, props: { handlers: [same, other] } });
		const second = await render(Many, { renderer, props: { handlers: [same] } });
		await second.unmount();
		mockInput.pressKey("a");
		expect(heard).toEqual(["same", "other"]);
	});

	it("calls the handlers in order, each of them once, until one stops the key", async () => {
		const heard: string[] = [];
		vi.spyOn(console, "error").mockImplementation(() => {});
		onTestFinished(() => void vi.restoreAllMocks());
		const handlers = [
			(key: KeyEvent) => heard.push(`first ${key.name}`),
			() => {
				throw new Error("the handler failed");
			},
			(key: KeyEvent) => {
				heard.push(`third ${key.name}`);
				if (key.name === "s") {
					key.stopPropagation();
				}
			},
			(key: KeyEvent) => heard.push(`last ${key.name}`),
		];
		const app = await start(Many, { handlers });
		app.setup.mockInput.pressKey("a");
		app.setup.mockInput.pressKey("s");
		expect(heard).toEqual(["first a", "third a", "last a", "first s", "third s"]);
		expect(console.error).toHaveBeenCalledTimes(2);
	});
});

it("onKey hears no key once its component is gone, also the one that took it away", async () => {
	const Dialog = svelte`
		<script>
			import { onKey } from "@sohedra/svelte-opentui";
			let { log } = $props();
			onKey((key) => log(key.name));
		</script>
	`;
	const Host = svelte`
		<script>
			import { mount, onKey, unmount, useRenderer } from "@sohedra/svelte-opentui";
			let { Dialog, log } = $props();
			const target = useRenderer().root;
			let dialog;
			export const open = () => (dialog = mount(Dialog, { target, props: { log } }));
			onKey(() => void unmount(dialog));
		</script>
	`;
	const log = vi.fn();
	const app = await start(Host, { Dialog, log });
	app.exports.open();
	flushSync();
	app.setup.mockInput.pressKey("x");
	expect(log).not.toHaveBeenCalled();
});

describe("onPaste", () => {
	it("hears a paste before the focused element, and can keep it from it", async () => {
		const pasted: string[] = [];
		const inputs: string[] = [];
		const app = await start(Listener, {
			onpaste(event: PasteEvent) {
				const text = decodePasteBytes(event.bytes);
				pasted.push(text);
				if (text === "forbidden") {
					event.preventDefault();
				}
			},
			oninput: (value: string) => inputs.push(value),
		});
		await app.setup.mockInput.pasteBracketedText("allowed");
		await app.setup.mockInput.pasteBracketedText("forbidden");
		expect(pasted).toEqual(["allowed", "forbidden"]);
		expect(inputs).toEqual(["allowed"]);
	});
});

describe("onSelection", () => {
	it("hears what a drag selected, once it ends", async () => {
		const selected: string[] = [];
		const app = await start(Listener, {
			onselection: (selection: { getSelectedText(): string }) => {
				selected.push(selection.getSelectedText());
			},
		});
		await app.frame();
		await app.setup.mockMouse.drag(0, 0, 4, 0);
		expect(selected).toEqual([expect.stringMatching(/^some/)]);
	});
});

it("no listener stays once the component is unmounted", async () => {
	const { renderer } = await testRenderer();
	const { keyInput } = renderer;
	const count = (): number[] => [
		keyInput.listenerCount("keypress"),
		keyInput.listenerCount("keyrelease"),
		keyInput.listenerCount("paste"),
		renderer.listenerCount("selection"),
	];
	const before = count();
	const app = await render(Listener, { renderer, props: { release: true } });
	// The app hears pastes too, to show what came before them.
	const [keys, releases, pastes, selections] = before as [number, number, number, number];
	expect(count()).toEqual([keys + 1, releases + 1, pastes + 2, selections + 1]);
	await app.unmount();
	expect(count()).toEqual(before);
});
