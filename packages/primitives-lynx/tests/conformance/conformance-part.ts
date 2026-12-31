// `describeConformance`: the contract every part on an element keeps on Lynx, as on the web: extra
// props, `class` and `style` as values and functions of state, `bind:ref`, attachments, the
// `render` and `children` snippets, and the user's press before the part's own.
import { resetLogs, type SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxElement } from "@sohedra/svelte-lynx";
import { render, screen, userEvent, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import type { Snippet } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import ConformanceHarness from "./fixtures/conformance-harness.svelte";

/** The props the harness gives a `wrapper`. */
export type ConformanceWrapperProps = {
	children: Snippet;
	/** The props that turn the part's state on or off. */
	stateProps: Record<string, unknown>;
};

/** The parts a part is placed in, which its component's tests write. */
export type ConformanceWrapper =
	| "accordion"
	| "accordion-item"
	| "avatar"
	| "checkbox"
	| "collapsible"
	| "field"
	| "fieldset"
	| "meter"
	| "number-field"
	| "slider"
	| "dialog"
	| "alert-dialog"
	| "scroll-area"
	| "scroll-area-viewport"
	| "toast"
	| "drawer"
	| "menu"
	| "select"
	| "combobox"
	| "context-menu"
	| "menu-checked"
	| "otp-field"
	| "password-field"
	| "popover"
	| "progress"
	| "radio"
	| "radio-group"
	| "switch-thumb"
	| "tabs"
	| "toolbar";

/** A part as the conformance suite sees it. */
export interface ConformanceSetup<State> {
	/**
	 * The element it renders.
	 * @default "view"
	 */
	readonly tag?: "input" | "scroll-view" | "text" | undefined;
	/** The parts it must be placed in, rendered around it. */
	readonly wrapper?: ConformanceWrapper;
	/** Props the part always gets. */
	readonly props?: Record<string, unknown>;
	/** A state the part shows, with the props that turn it on, and off for a part that stays. */
	readonly state?: {
		readonly on: Record<string, unknown>;
		readonly off?: Record<string, unknown>;
		readonly isOn: (state: State) => boolean;
		/** The class it has then, and not when it is off. */
		readonly className?: string | undefined;
	};
	/** What Lynx or the user does before the part shows. */
	readonly ready?: () => Promise<void>;
	/** For a part a tap presses: reads what its own press changes. */
	readonly readPress?: (part: ScreenElement) => unknown;
}

/** `name` is the part's public name, as `Switch.Root`. */
export function describeConformance<State>(name: string, setup: ConformanceSetup<State>): void {
	const { state } = setup;
	/** A text field holds no children. */
	const isLeaf = setup.tag === "input";
	const isOn = (value: unknown) => state?.isOn(value as State) ?? false;
	const byState = (on: string, off: string) => (value: unknown) => (isOn(value) ? on : off);

	async function renderPart(props: Record<string, unknown> = {}) {
		const { partProps, ...others } = props as { partProps?: Record<string, unknown> };
		const all = (given: Record<string, unknown> | undefined) => ({ ...setup.props, ...given });
		const { rerender } = await render(ConformanceHarness, {
			props: {
				part: name,
				wrapper: setup.wrapper,
				stateProps: state?.on ?? {},
				isOn,
				...others,
				partProps: all(partProps),
			},
		});
		await setup.ready?.();
		return {
			update: (next: { partProps?: Record<string, unknown>; [key: string]: unknown }) =>
				rerender({ ...next, ...(next.partProps ? { partProps: all(next.partProps) } : {}) }),
		};
	}
	const part = () => screen.getByTestId("part");

	describe(`${name} conformance`, () => {
		afterEach(() => {
			vi.restoreAllMocks();
			resetLogs();
		});

		it("renders its element, with the user's attributes on it", async () => {
			await renderPart({ partProps: { "data-kind": "own" } });
			expect(part().tag).toBe(setup.tag ?? "view");
			expect(part().attribute("data-kind")).toBe("own");
		});

		it.skipIf(isLeaf)("gives its children its state", async () => {
			const { update } = await renderPart();
			// Beside what a part itself has in it.
			expect(part().text).toContain(state ? "on" : "off");
			if (!state?.off) return;
			await update({ stateProps: state.off });
			expect(part().text).toContain("off");
		});

		if (state?.className) {
			const { className, off } = state;
			it("has a class for its state, behind the user's", async () => {
				const { update } = await renderPart({ partProps: { class: "a" } });
				const classes = () => String(part().attribute("class")).split(" ");
				expect(classes()[0]).toBe("a");
				expect(classes()).toContain(className);
				if (!off) return;
				await update({ stateProps: off });
				expect(classes()).not.toContain(className);
			});
		}

		it("takes class and style as values and as functions of its state", async () => {
			const { update } = await renderPart({
				partProps: { class: "a", style: "border-width: 1px" },
			});
			expect(part().attribute("class")).toContain("a");
			expect(part()).toHaveStyle({ "border-width": "1px" });
			await update({
				partProps: {
					class: byState("is-on", "is-off"),
					style: byState("border-width: 2px", "border-width: 3px"),
				},
			});
			expect(part().attribute("class")).toContain(state ? "is-on" : "is-off");
			expect(part()).toHaveStyle({ "border-width": state ? "2px" : "3px" });
		});

		it("binds its element to ref, and null once it is gone", async () => {
			const refs: (LynxElement | null)[] = [];
			const attached: LynxElement[] = [];
			const attach = (element: LynxElement) => void attached.push(element);
			const { update } = await renderPart({ refs, attach });
			expect(attached).toHaveLength(1);
			expect(refs.at(-1)).toBe(attached[0]);
			await update({ shown: false });
			expect(refs.at(-1)).toBeNull();
		});

		it("renders the user's element in place of its own", async () => {
			await renderPart({ render: "scroll-view", partProps: { class: "a" } });
			expect(part().tag).toBe("scroll-view");
			expect(part().attribute("class")).toContain("a");
			expect(part().attribute("data-on")).toBe(String(state !== undefined));
			const content = state ? "on" : "off";
			expect(part().text).toContain(isLeaf ? "" : content);
		});

		it("warns when the render snippet doesn't spread its props", async () => {
			const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
			await renderPart({ render: "ignore-props" });
			await vi.waitFor(() =>
				expect(warned).toHaveBeenCalledWith(
					"Sohedra: The render snippet must spread `props` onto an element.",
				),
			);
		});

		if (setup.readPress) {
			const { readPress } = setup;
			it("runs the user's ontap before its own, which preventSohedraHandler skips", async () => {
				let prevent = true;
				const heard: string[] = [];
				const ontap = (event: SohedraEvent<object>) => {
					heard.push("user");
					if (prevent) {
						event.preventSohedraHandler();
					}
				};
				await renderPart({ partProps: { ontap } });
				const before = readPress(part());
				await userEvent.tap(part());
				expect(heard).toEqual(["user"]);
				expect(readPress(part())).toEqual(before);
				prevent = false;
				await userEvent.tap(part());
				expect(heard).toEqual(["user", "user"]);
				expect(readPress(part())).not.toEqual(before);
			});
		}
	});
}
