// `describeConformance`: the contract every part keeps in the browser (its element, axe, handlers
// and state attributes), and for one part per renderer also extra props, class and style,
// `bind:ref`, attachments, the render and children snippets, and server rendering with hydration.
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../kit/kit-axe.js";
import { settle } from "../kit/kit-frames.js";
import { renderPartOnServer, ssrHydration } from "../kit/kit-server.js";
import {
	harnessProps,
	serverRenderProps,
	type ConformanceSetup,
	type HarnessOptions,
} from "./conformance-setup.js";
import ConformanceHarness from "./fixtures/conformance-harness.svelte";

const RENDER_WITHOUT_SPREAD_WARNING =
	"Sohedra: The render snippet must spread `props` onto an element.";

/** Every event a part's own handlers hear, and those a user's must still hear beside them. */
const EVENT_TYPES = [
	"click",
	"mousedown",
	"mouseup",
	"mousemove",
	"pointerdown",
	"pointerup",
	"pointerenter",
	"keydown",
	"keyup",
	"focus",
	"blur",
	"focusin",
	"focusout",
	"input",
	"change",
	"submit",
] as const;

const NON_BUBBLING = new Set<string>(["focus", "blur", "pointerenter"]);

/**
 * The parts that run the whole contract: one for each component that renders a part's element
 * (`Part` itself, and each foundation part that wraps it) and one for each setup option that changes
 * a case. Every other part runs the cases its own markup and listeners decide.
 */
const FULL_CONTRACT = new Set([
	// `Part`: stateless, stateful by its props, by a wrapper, with a hidden input, on a range input,
	// as a void element, inside a portal, as a list item, with ids assigned on mount.
	"Form",
	"Toggle",
	"Switch.Thumb",
	"Switch.Root",
	"Slider.Thumb",
	"Input",
	"Popover.Popup",
	"Menu.Item",
	"Combobox.Item",
	"Separator",
	// The foundation's parts.
	"Checkbox.Indicator",
	"Popover.Arrow",
	"Popover.Backdrop",
	"Popover.Portal",
	"Popover.Positioner",
	"Popover.Viewport",
	"Select.ScrollUpArrow",
]);

/** Whether an event of `type` reaches the part from its content: it bubbles, and isn't a submit. */
function reachesFromInside(type: string): boolean {
	// A form doesn't hear a `submit` dispatched on an element inside it.
	return !NON_BUBBLING.has(type) && type !== "submit";
}

/** An event of `type`, as the browser builds it. */
function createEvent(type: string): Event {
	const init = { bubbles: !NON_BUBBLING.has(type), cancelable: true, composed: true };
	if (type.startsWith("pointer")) {
		return new PointerEvent(type, init);
	}
	if (type.startsWith("mouse") || type === "click") {
		return new MouseEvent(type, init);
	}
	if (type.startsWith("key")) {
		return new KeyboardEvent(type, init);
	}
	if (type.startsWith("focus") || type === "blur") {
		return new FocusEvent(type, init);
	}
	return type === "input" ? new InputEvent(type, init) : new Event(type, init);
}

/**
 * The conformance suite every part runs in the browser. Its hydration case has the server render
 * the part when it runs, from the modules the setup's `server` names.
 */
export function describeConformance<State>(name: string, setup: () => ConformanceSetup<State>) {
	// A part with empty state (Form) has no state to toggle: its state checks are skipped.
	const stateless = !setup().state;
	// The state props and checks of a stateful part (only read in the stateful tests).
	const stateOf = () => setup().state!;
	// Tests that don't apply to the part are left out, not reported as skipped.
	const full = FULL_CONTRACT.has(name);
	const whenFull = full ? it : omit;
	const whenFullStateful = full && !stateless ? it : omit;
	const whenFullStateless = full && stateless ? it : omit;

	describe(`${name} conformance`, () => {
		async function renderPart(options: HarnessOptions = {}) {
			const base = setup();
			const result = await render(ConformanceHarness, {
				props: harnessProps(base, options),
			});
			return {
				...result,
				part: result.getByTestId("part"),
				getRef: () => result.component.getRef(),
				update: (next: HarnessOptions) => result.rerender(harnessProps(base, next)),
			};
		}

		it("renders its default element", async () => {
			const { part } = await renderPart();
			await expect.element(part).toBeInTheDocument();
			expect(part.element().tagName.toLowerCase()).toBe(setup().defaultTag);
		});

		it("has no axe violations in its default rendered state", async () => {
			const { axe } = setup();
			const { part } = await renderPart({ withChildren: true, partProps: axe?.props });
			await expect.element(part).toBeInTheDocument();
			await expectNoAxeViolations(document.body, axe);
		});

		whenFull("forwards extra props", async () => {
			const { getByTestId } = await renderPart({
				// Not `id`: some parts put it elsewhere (Switch.Root puts it on its hidden input).
				partProps: { "data-testid": "forwarded", "aria-label": "Label", lang: "fr" },
			});
			const part = getByTestId("forwarded");
			if (setup().ariaOnInput) {
				// The part gives its ARIA props to the range input it renders (Slider.Thumb).
				const input = part.element().querySelector('input[type="range"]');
				expect(input).toHaveAttribute("aria-label", "Label");
				expect(part.element()).not.toHaveAttribute("aria-label");
			} else {
				await expect.element(part).toHaveAttribute("aria-label", "Label");
			}
			await expect.element(part).toHaveAttribute("lang", "fr");
		});

		(full || setup().readOwnClick ? it : omit)(
			"merges user handlers before its own and honours preventSohedraHandler",
			async () => {
				const { readOwnClick } = setup();
				const calls: string[] = [];
				let prevent = true;
				const onclick = (event: SohedraEvent<MouseEvent>) => {
					calls.push("user");
					if (prevent) {
						event.preventSohedraHandler();
					}
				};
				// Children give the element a size, so it can be clicked.
				const { part } = await renderPart({ withChildren: true, partProps: { onclick } });
				await expect.element(part).toBeInTheDocument();
				const initial = readOwnClick?.(part.element());

				await userEvent.click(part);
				flushSync();
				expect(calls).toEqual(["user"]);
				if (readOwnClick) {
					expect(readOwnClick(part.element())).toEqual(initial);
				}

				prevent = false;
				await userEvent.click(part);
				flushSync();
				expect(calls).toEqual(["user", "user"]);
				if (readOwnClick) {
					expect(readOwnClick(part.element())).not.toEqual(initial);
				}
			},
		);

		it("runs the user's handler of every event, on its element and from inside it", async () => {
			const handlers = Object.fromEntries(EVENT_TYPES.map((type) => [`on${type}`, vi.fn()]));
			const { part } = await renderPart({
				withChildren: true,
				withContent: true,
				partProps: handlers,
			});
			await expect.element(part).toBeInTheDocument();
			if (setup().content) {
				await expect.element(part.getByTestId("content")).toBeInTheDocument();
				await settle();
			}
			const element = part.element();
			const inside =
				element.querySelector('[data-testid="content"]') ??
				element.querySelector('[data-testid="children"]');
			// Firefox submits a form on a synthetic `submit` nothing cancels, which would load the
			// page: the document cancels it.
			const stopSubmit = (event: Event) => event.preventDefault();
			element.ownerDocument.addEventListener("submit", stopSubmit);
			onTestFinished(() => element.ownerDocument.removeEventListener("submit", stopSubmit));
			// Synthetic: every type, also those no input sends to this element (a `focusout` on a
			// `div`), and from its content too, which a portal may have moved out of the app's root.
			for (const type of EVENT_TYPES) {
				const handler = handlers[`on${type}`];
				const input = setup().inputHandlers?.includes(type) ? element.querySelector("input") : null;
				const targets = input
					? [input]
					: inside && reachesFromInside(type)
						? [element, inside]
						: [element];
				for (const target of targets) {
					// A focus event comes to the element that has focus. A list item focuses itself on one,
					// which would add a real event where nothing focused it before (WebKit ignores a
					// mousemove that doesn't move, the one that focuses it elsewhere).
					if (type === "focus" && target instanceof HTMLElement) {
						target.focus();
						flushSync();
					}
					const before = handler.mock.calls.length;
					target.dispatchEvent(createEvent(type));
					flushSync();
					expect(handler.mock.calls.length, `on${type} from <${target.tagName}>`).toBe(before + 1);
				}
			}
		});

		const ownHandlers = Object.entries(setup().ownHandlers ?? {}).map(([type, own]) => ({
			type,
			own,
		}));
		(ownHandlers.length > 0 ? it.each(ownHandlers) : omitEach)(
			"runs the user's on$type before its own handler, which preventSohedraHandler skips",
			async ({ type, own }) => {
				const calls: string[] = [];
				let prevent = true;
				const handler = (event: SohedraEvent<Event>) => {
					calls.push(type);
					if (prevent) {
						event.preventSohedraHandler();
					}
				};
				const { part } = await renderPart({
					withChildren: true,
					partProps: { ...own.partProps, [`on${type}`]: handler },
				});
				await expect.element(part).toBeInTheDocument();
				const element = part.element() as HTMLElement;
				const initial = own.read(element);

				await own.fire(element);
				flushSync();
				expect(calls).toContain(type);
				expect(own.read(element)).toEqual(initial);

				prevent = false;
				const heard = calls.length;
				await own.fire(element);
				await expect.poll(() => own.read(element)).not.toEqual(initial);
				expect(calls.length).toBeGreaterThan(heard);
			},
		);

		whenFullStateless("accepts class as a value or a function of its state", async () => {
			const { part, update } = await renderPart({ partProps: { class: "a" } });
			await expect.element(part).toHaveClass("a");

			await update({ partProps: { class: (s: State) => (s ? "fn" : "none") } });
			await expect.element(part).toHaveClass("fn");
		});

		whenFullStateless("accepts style as a value or a function of its state", async () => {
			const { part, update } = await renderPart({
				partProps: { style: "color: rgb(255, 0, 0)" },
			});
			await expect.element(part).toHaveStyle({ color: "rgb(255, 0, 0)" });

			await update({
				partProps: {
					style: (s: State) => (s ? "color: rgb(0, 128, 0)" : "color: rgb(0, 0, 255)"),
				},
			});
			await expect.element(part).toHaveStyle({ color: "rgb(0, 128, 0)" });
		});

		whenFullStateful("accepts class as a value or a function of state", async () => {
			const state = stateOf();
			const byState = (s: State) => (state.isOn(s) ? "on" : "off");
			const { part, update } = await renderPart({ partProps: { class: "a" } });
			await expect.element(part).toHaveClass("a");

			await update({ partProps: { ...state.on, class: byState } });
			await expect.element(part).toHaveClass("on");

			await update({ partProps: { ...state.off, class: byState } });
			await expect.element(part).toHaveClass("off");
			await expect.element(part).not.toHaveClass("on");
		});

		whenFullStateful("accepts style as a value or a function of state", async () => {
			const state = stateOf();
			const byState = (s: State) =>
				state.isOn(s) ? "color: rgb(0, 128, 0)" : "color: rgb(0, 0, 255)";
			const { part, update } = await renderPart({
				partProps: { style: "color: rgb(255, 0, 0)" },
			});
			await expect.element(part).toHaveStyle({ color: "rgb(255, 0, 0)" });

			await update({ partProps: { ...state.on, style: byState } });
			await expect.element(part).toHaveStyle({ color: "rgb(0, 128, 0)" });

			await update({ partProps: { ...state.off, style: byState } });
			await expect.element(part).toHaveStyle({ color: "rgb(0, 0, 255)" });
		});

		(stateless ? omit : it)("renders state as data attributes", async () => {
			const state = stateOf();
			const { part, update } = await renderPart({ partProps: state.on });
			await expect.element(part).toHaveAttribute(state.attribute);

			await update({ partProps: state.off });
			await expect.element(part).not.toHaveAttribute(state.attribute);
		});

		whenFull("exposes the element through bind:ref", async () => {
			const { part, getRef } = await renderPart();
			await expect.element(part).toBeInTheDocument();
			expect(getRef()).toBe(part.element());
		});

		whenFull("passes attachments on the part through to the element", async () => {
			const attach = vi.fn();
			const { part } = await renderPart({ attach });
			await expect.element(part).toBeInTheDocument();
			expect(attach).toHaveBeenCalledWith(part.element());
		});

		whenFullStateful("passes state to the render snippet", async () => {
			const state = stateOf();
			const { part, update } = await renderPart({ render: "button", partProps: state.on });
			await expect.element(part).toHaveAttribute("data-on", "true");

			await update({ render: "button", partProps: state.off });
			await expect.element(part).toHaveAttribute("data-on", "false");
		});

		whenFull("replaces the element with the render snippet", async () => {
			const { state } = setup();
			const { part, getRef } = await renderPart({ render: "button", partProps: state?.on });
			await expect.element(part).toBeInTheDocument();
			expect(part.element().tagName).toBe("BUTTON");
			if (state) {
				await expect.element(part).toHaveAttribute(state.attribute);
			}
			expect(getRef()).toBe(part.element());
		});

		(full && !stateless ? it.skipIf(setup().childless) : omit)(
			"passes state to the children snippet",
			async () => {
				const state = stateOf();
				const { part, getByTestId, update } = await renderPart({
					withChildren: true,
					partProps: state.on,
				});
				const children = getByTestId("children");
				await expect.element(children).toHaveTextContent("on");
				expect(part.element().contains(children.element())).toBe(true);

				await update({ withChildren: true, partProps: state.off });
				await expect.element(children).toHaveTextContent("off");
			},
		);

		(full && !stateless ? it.skipIf(setup().childless) : omit)(
			"passes its content to the render snippet",
			async () => {
				const state = stateOf();
				const warn = vi.spyOn(console, "warn");
				try {
					const { part, getByTestId, update } = await renderPart({
						render: "button",
						withChildren: true,
						partProps: state.on,
					});
					const children = getByTestId("children");
					await expect.element(children).toHaveTextContent("on");
					expect(part.element().tagName).toBe("BUTTON");
					expect(part.element().contains(children.element())).toBe(true);

					await update({ render: "button", withChildren: true, partProps: state.off });
					await expect.element(children).toHaveTextContent("off");
					expect(warn).not.toHaveBeenCalled();
				} finally {
					warn.mockRestore();
				}
			},
		);

		whenFull("survives server rendering and hydration", async () => {
			const html = await renderPartOnServer(setup());
			const { state, clientOnly } = setup();
			if (clientOnly) {
				// The part renders only after mount, possibly outside the container (a Portal moves it).
				let hydrated: { tag: string; attributes: Record<string, string> } | null = null;
				const { before, after } = ssrHydration(
					ConformanceHarness,
					serverRenderProps(setup()),
					html,
					(container) => {
						const part = container.ownerDocument.querySelector('[data-testid="part"]');
						hydrated = part && {
							tag: part.tagName.toLowerCase(),
							attributes: Object.fromEntries(
								Array.from(part.attributes, (attribute) => [attribute.name, attribute.value]),
							),
						};
					},
				);
				expect(before).not.toContainEqual(
					expect.objectContaining({ data: expect.objectContaining({ "data-testid": "part" }) }),
				);
				expect(hydrated).toEqual({
					tag: setup().defaultTag,
					attributes: expect.objectContaining(
						state ? { [state.attribute]: expect.any(String) } : {},
					),
				});
				// What the server did render is kept by hydration.
				expect(after).toEqual(expect.arrayContaining(before));
				return;
			}
			const { before, after } = ssrHydration(ConformanceHarness, serverRenderProps(setup()), html);
			expect(before).toContainEqual(
				expect.objectContaining({ data: expect.objectContaining({ "data-testid": "part" }) }),
			);
			if (state) {
				expect(before).toContainEqual(
					expect.objectContaining({
						data: expect.objectContaining({ [state.attribute]: expect.any(String) }),
					}),
				);
			}
			const settled = setup().settledOnMount ?? {};
			const idsAssignedOnMount = setup().idsAssignedOnMount ?? false;
			// Each settled attribute goes from its server value to its client value; the rest stays.
			const settle = (snapshots: typeof before, side: "server" | "client") =>
				snapshots.map((snapshot, index) => {
					const data = { ...snapshot.data };
					for (const [key, values] of Object.entries(settled)) {
						if (key in data) {
							expect(data[key], `${key} (${side})`).toBe(values[side]);
							delete data[key];
						}
					}
					// An id the client assigns on mount: none on the server, one after hydration.
					if (idsAssignedOnMount && before[index]?.id === "" && after[index]?.id !== "") {
						return { ...snapshot, id: "", data };
					}
					return { ...snapshot, data };
				});
			expect(settle(after, "client")).toEqual(settle(before, "server"));
		});

		whenFull(
			"does not throw when the render snippet ignores props, and warns in development",
			async () => {
				const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
				try {
					const { getByText, getRef } = await renderPart({ render: "ignore-props" });
					await expect.element(getByText("ignored props")).toBeInTheDocument();
					expect(getRef()).toBeNull();
					await expect
						.poll(() => warn.mock.calls.filter((args) => args[0] === RENDER_WITHOUT_SPREAD_WARNING))
						.toHaveLength(1);
				} finally {
					warn.mockRestore();
				}
			},
		);

		whenFullStateful("keeps state and moves the ref when render is toggled", async () => {
			const { readOwnClick, defaultTag } = setup();
			const state = stateOf();
			// A size, so the element can be clicked without children (which the render snippet ignores).
			const style = "display: inline-block; width: 16px; height: 16px";
			const { part, getRef, component } = await renderPart({
				partProps: { ...(readOwnClick ? state.off : state.on), style },
			});
			if (readOwnClick) {
				// Turn the state on through the part itself, so only the part holds it.
				await expect.element(part).not.toHaveAttribute(state.attribute);
				await userEvent.click(part);
			}
			await expect.element(part).toHaveAttribute(state.attribute);
			expect(getRef()).toBe(part.element());

			component.setRender("button");
			flushSync();
			await expect.element(part).toHaveAttribute(state.attribute);
			expect(part.element().tagName).toBe("BUTTON");
			expect(getRef()).toBe(part.element());

			component.setRender(undefined);
			flushSync();
			await expect.element(part).toHaveAttribute(state.attribute);
			expect(part.element().tagName.toLowerCase()).toBe(defaultTag);
			expect(getRef()).toBe(part.element());
		});
	});
}

function omit(_name: string, _test: () => unknown): void {}

function omitEach(_name: string, _test: (...args: never[]) => unknown): void {}
