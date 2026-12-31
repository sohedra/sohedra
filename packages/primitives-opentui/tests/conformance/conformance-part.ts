// `describeConformance`: the contract every part on a box keeps in the terminal, as on the web:
// extra options, `bind:ref`, attachments, the `render` and `children` snippets, and the user's
// press before the part's own. A terminal has no `class` or `style`.
import { BoxRenderable, InputRenderable, ScrollBoxRenderable, TextRenderable } from "@opentui/core";
import type { TestRendererSetup } from "@opentui/core/testing";
import { resetLogs, type SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { type Component, flushSync, type Snippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { drawn } from "../kit/kit-app.js";
import ConformanceHarness from "./fixtures/conformance-harness.svelte";

/** The props the harness gives a `wrapper`. */
export type ConformanceWrapperProps = {
	children: Snippet;
	/** The props that turn the part's state on. */
	stateProps: Record<string, unknown>;
};

/** What a test changes in the harness. */
export interface ConformanceControls {
	/** Takes the part away. */
	hide?: () => void;
}

/** A part as the conformance suite sees it. */
export interface ConformanceSetup<State> {
	/** The part, a component whatever its props. */
	readonly part: unknown;
	/** Whether it renders a text, whose content is words alone. */
	readonly isText?: boolean | undefined;
	/** Whether it renders a text field, which holds no children. */
	readonly isInput?: boolean | undefined;
	/** The parts it must be placed in, rendered around it. */
	readonly wrapper?: Component<ConformanceWrapperProps>;
	/** Props the part always gets. */
	readonly props?: Record<string, unknown>;
	/** A state the part shows, with the props that turn it on. */
	readonly state?: {
		readonly on: Record<string, unknown>;
		readonly isOn: (state: State) => boolean;
	};
	/** For a part a press changes: whether its own press shows in the state `isOn` reads, and whether Space alone
	 * presses it. */
	readonly pressable?: boolean | "space";
}

/** Draws until what a popup waits for has settled. */
async function settle(setup: TestRendererSetup): Promise<string> {
	for (let i = 0; i < 4; i++) {
		flushSync();
		await setup.renderOnce();
	}
	return setup.captureCharFrame();
}

export function describeConformance<State>(name: string, setup: ConformanceSetup<State>): void {
	const { state } = setup;
	const shown = state ? "is on" : "is off";

	async function renderPart(props: Record<string, unknown> = {}) {
		const { partProps, ...others } = props as { partProps?: Record<string, unknown> };
		const refs: (OpenTUIElement | null)[] = [];
		const controls: ConformanceControls = {};
		const app = await drawn(
			ConformanceHarness,
			{
				// Boundary: a part is a component, and a case gives it only props it has.
				part: setup.part as Component<Record<string, unknown>>,
				wrapper: setup.wrapper,
				stateProps: state?.on ?? {},
				isOn: (value: unknown) => state?.isOn(value as State) ?? false,
				isText: setup.isText,
				refs,
				controls,
				...others,
				partProps: { ...setup.props, ...partProps },
			},
			40,
			12,
		);
		const frame = await settle(app);
		return { app, refs, controls, frame, box: () => app.renderer.root.findDescendantById("part") };
	}

	describe(`${name} conformance`, () => {
		afterEach(() => {
			vi.restoreAllMocks();
			resetLogs();
		});

		it("renders a box with the user's options, and gives its children its state", async () => {
			const { box, frame } = await renderPart({ partProps: { marginLeft: 2 } });
			const element = setup.isInput
				? InputRenderable
				: setup.isText
					? TextRenderable
					: BoxRenderable;
			expect(box()).toBeInstanceOf(element);
			expect(frame).toContain(setup.isInput ? "" : shown);
		});

		it("binds its element to ref, and null once it is gone", async () => {
			const attached: OpenTUIElement[] = [];
			const attach = (element: OpenTUIElement) => void attached.push(element);
			const { app, refs, controls } = await renderPart({ attach });
			expect(attached).toHaveLength(1);
			expect(refs.at(-1)).toBe(attached[0]);
			controls.hide!();
			await settle(app);
			expect(refs.at(-1)).toBeNull();
		});

		// A scrollbox takes no text field's events.
		it.skipIf(setup.isInput)("renders the user's element in place of its own", async () => {
			const { box, frame } = await renderPart({ render: "scrollbox", partProps: { height: 3 } });
			expect(box()).toBeInstanceOf(ScrollBoxRenderable);
			expect(frame).toContain(state ? "rendered on" : "rendered off");
			expect(frame).toContain(shown);
		});

		it("warns when the render snippet doesn't spread its props", async () => {
			const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
			await renderPart({ render: "ignore-props" });
			expect(warned).toHaveBeenCalledWith(
				"Sohedra: The render snippet must spread `props` onto an element.",
			);
		});

		if (setup.pressable) {
			it("runs the user's onPress before its own, which preventSohedraHandler skips", async () => {
				let prevent = true;
				const heard: string[] = [];
				const onPress = (event: SohedraEvent<object>) => {
					heard.push("user");
					if (prevent) {
						event.preventSohedraHandler();
					}
				};
				const { app, box } = await renderPart({ partProps: { onPress } });
				box()!.focus();
				const press = () =>
					setup.pressable === "space" ? app.mockInput.pressKey(" ") : app.mockInput.pressEnter();
				press();
				expect(heard).toEqual(["user"]);
				expect(await settle(app)).toContain("is on");
				prevent = false;
				press();
				expect(heard).toEqual(["user", "user"]);
				expect(await settle(app)).not.toContain("is on");
			});
		}
	});
}
