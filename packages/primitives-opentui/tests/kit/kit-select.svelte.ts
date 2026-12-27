import type { InputRenderable, Renderable } from "@opentui/core";
import { createTestRenderer, type TestRendererSetup } from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";
import { type Component, flushSync } from "svelte";
import { expect, onTestFinished } from "vitest";

export interface DrawnSelect<Props, Exports> {
	readonly setup: TestRendererSetup;
	readonly keys: TestRendererSetup["mockInput"];
	readonly mouse: TestRendererSetup["mockMouse"];
	/** The app's props: a test sets one as the app would. */
	readonly props: Props;
	readonly app: Exports;
	/** What the app was told, in order. */
	readonly log: string[];
	/** Runs `act`, then draws until nothing waits. */
	readonly act: (act?: () => unknown) => Promise<void>;
	readonly find: (id: string) => Renderable | undefined;
	/** The lines on the screen, without the spaces after them. */
	readonly screen: () => string[];
	/** The lines `id`'s box takes on the screen, without its border; `null` while it isn't shown. */
	readonly linesOf: (id: string) => string[] | null;
	/** The lines of the open popup; `null` while it is closed. */
	readonly listed: () => string[] | null;
	/** What the trigger says, without its arrow. */
	readonly label: () => string;
	/** Whether the trigger's arrow says that the select is open. */
	readonly saysOpen: () => boolean;
	/** The names of the items marked as highlighted on the screen. */
	readonly highlighted: () => string[];
	/** The names of the items marked as chosen on the screen. */
	readonly chosen: () => string[];
	/** The id of what has focus: an item's is `item <its label>`. */
	readonly focused: () => string | null;
	/** Focus on `id`, as an app gives it. */
	readonly focus: (id: string) => Promise<void>;
	readonly press: (key: KeyName, modifiers?: { shift?: boolean }) => Promise<void>;
	/** Types `text`, one key after another. */
	readonly type: (text: string) => Promise<void>;
	/** Clicks in `id`'s box, `dx` cells into it. */
	readonly click: (id: string, dx?: number) => Promise<void>;
	/** Moves the mouse onto `id`'s box, `dx` cells into it. */
	readonly hover: (id: string, dx?: number) => Promise<void>;
	/** Where `id`'s box is: x, y, width, height. */
	readonly boxOf: (id: string) => readonly [number, number, number, number];
	/** What is typed in the text field `id`. */
	readonly textIn: (id: string) => string;
}

const KEYS = {
	Enter: "RETURN",
	Space: " ",
	Escape: "ESCAPE",
	Tab: "TAB",
	Up: "ARROW_UP",
	Down: "ARROW_DOWN",
	Left: "ARROW_LEFT",
	Right: "ARROW_RIGHT",
	Home: "HOME",
	End: "END",
	Back: "BACKSPACE",
} as const;
export type KeyName = keyof typeof KEYS;

/** A box's border and a scrollbar. */
const FRAME = /[╭╮╰╯┌┐└┘─│█▄▀]/g;

/**
 * Draws `component`, whose props a test may change, on a `size` screen. Keys come as the kitty protocol
 * sends them, where Escape is a whole key at once.
 */
export async function drawSelect<
	Props extends { log?: string[] },
	Exports extends Record<string, unknown>,
>(
	component: Component<Props, Exports, string>,
	given: NoInfer<Props>,
	size: { width?: number; height?: number } = {},
): Promise<DrawnSelect<Props, Exports>> {
	const setup = await createTestRenderer({ width: 40, height: 20, ...size, kittyKeyboard: true });
	onTestFinished(() => setup.dispose());
	const { renderer, mockInput: keys, mockMouse: mouse } = setup;
	const log: string[] = [];
	let props = $state.raw({ log, ...given });
	// Not a `$state` object, which would hand the app copies of the values a test gives it.
	const live = new Proxy({} as Props & object, {
		get: (_, key) => props[key as keyof typeof props],
		set: (_, key, value) => ((props = { ...props, [key]: value }), true),
		has: (_, key) => key in props,
		ownKeys: () => Reflect.ownKeys(props),
		getOwnPropertyDescriptor: (_, key) => ({
			enumerable: true,
			configurable: true,
			value: props[key as keyof typeof props],
		}),
	});
	const app = await render(component as Component<Record<string, unknown>>, {
		renderer,
		props: live as Record<string, unknown>,
	});

	const act = async (run?: () => unknown) => {
		await run?.();
		// A popup mounts, is laid out, is placed, and is then drawn; what closed goes a frame later.
		for (let i = 0; i < 5; i++) {
			flushSync();
			await setup.renderOnce();
		}
	};
	const find = (id: string) => renderer.root.findDescendantById(id);
	const isShown = (id: string) => {
		for (let at: Renderable | null | undefined = find(id); at; at = at.parent) {
			if (!at.visible) return false;
			if (at === renderer.root) return true;
		}
		return false;
	};
	const boxOf = (id: string) => {
		const { x, y, width, height } = find(id)!;
		return [x, y, width, height] as const;
	};
	/** The cell `dx` into `id`'s box, in its middle row. */
	const cellIn = (id: string, dx: number) => {
		const [x, y, width, height] = boxOf(id);
		return [x + Math.min(dx, width - 1), y + Math.floor((height - 1) / 2)] as const;
	};
	const screen = () =>
		setup
			.captureCharFrame()
			.split("\n")
			.map((line) => line.trimEnd());
	const linesOf = (id: string) => {
		if (!isShown(id)) return null;
		const [x, y, width, height] = boxOf(id);
		const lines = setup
			.captureCharFrame()
			.split("\n")
			.slice(Math.max(y, 0), Math.max(y + height, 0));
		return lines
			.map((line) =>
				line
					.slice(x, x + width)
					.replace(FRAME, " ")
					.trim(),
			)
			.filter((line) => line !== "");
	};
	const listed = () => linesOf("popup");
	const nameOf = (line: string) => line.replace("›", "").replace("✓", "").trim();
	const marked = (mark: string) =>
		(listed() ?? []).filter((line) => line.includes(mark)).map((line) => nameOf(line));
	await act();
	// The items of a closed select mount a task after its trigger took focus.
	await act(() => new Promise((resolve) => setImmediate(resolve)));

	return {
		setup,
		keys,
		mouse,
		props: live as Props,
		app: app.exports as Exports,
		log,
		act,
		find,
		screen,
		linesOf,
		listed,
		label: () => (linesOf("trigger") ?? []).join(" ").replace(/[▲▼]/, "").trim(),
		saysOpen: () => (linesOf("trigger") ?? []).join("").includes("▲"),
		highlighted: () => marked("›"),
		chosen: () => marked("✓"),
		focused: () => {
			flushSync();
			return renderer.currentFocusedRenderable?.id ?? null;
		},
		focus: async (id) => {
			await act(() => find(id)!.focus());
		},
		press: (key, modifiers) => act(() => keys.pressKey(KEYS[key], modifiers)),
		type: async (text) => {
			for (const key of text) {
				await act(() => keys.pressKey(key));
			}
		},
		click: async (id, dx = 1) => {
			await act(() => mouse.click(...cellIn(id, dx)));
		},
		hover: async (id, dx = 1) => {
			await act(() => mouse.moveTo(...cellIn(id, dx)));
		},
		boxOf,
		textIn: (id) => (find(id) as InputRenderable).value,
	};
}

/** Puts focus on the trigger and waits until the hidden items a typed name finds are there. */
export async function focusClosed(
	select: Pick<DrawnSelect<object, object>, "focus" | "find" | "act">,
) {
	await select.focus("trigger");
	await expect
		.poll(async () => {
			await select.act();
			return select.find("popup");
		})
		.toBeDefined();
}
