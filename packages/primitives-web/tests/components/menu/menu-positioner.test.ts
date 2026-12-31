// Menu.Positioner: throws outside Menu.Portal; lazy flipping for a filter menu only; closes an open
// submenu when its parent closes (controlled, or through its close action); prop: anchor; prop:
// keepMounted; collision avoidance.

import {
	DROPDOWN_COLLISION_AVOIDANCE,
	POSITIONER_DEFAULTS,
} from "@sohedra/primitives-core/foundation/position";
import { isInaccessible } from "@testing-library/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render as renderComponent } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { Menu } from "#lib/components/menu/index.js";
import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";
import type * as Positioner from "#lib/foundation/position/position-positioner.svelte.js";

import { scriptedClick } from "../../kit/kit-events.js";
import { settle, nextTask } from "../../kit/kit-frames.js";
import MenuDeferredLazyFlipMenu from "./fixtures/menu-deferred-lazy-flip-menu.svelte";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuPartsPositionerAnchor from "./fixtures/menu-parts-positioner-anchor.svelte";
import MenuPartsPositionerKeepMounted from "./fixtures/menu-parts-positioner-keep-mounted.svelte";
import MenuPartsPositionerMissingPortal from "./fixtures/menu-parts-positioner-missing-portal.svelte";
import MenuPartsPositionerSubmenuSibling from "./fixtures/menu-parts-positioner-submenu-sibling.svelte";
import MenuPositionerCollision from "./fixtures/menu-positioner-collision.svelte";

const usePositionerSpy = vi.hoisted(() => vi.fn());

// The Positioner's options as the part passes them on; the spy records them and calls through.
vi.mock("#lib/foundation/position/position-positioner.svelte.js", async (importOriginal) => {
	const actual = await importOriginal<typeof Positioner>();
	return {
		...actual,
		usePositioner: ((...args: Parameters<typeof actual.usePositioner>) => {
			usePositionerSpy(args[1]());
			return actual.usePositioner(...args);
		}) satisfies typeof actual.usePositioner,
	};
});

// MenuPositioner.spec.tsx: `keepMounted` belongs to the Portal, not the Positioner.
export const positionerWithKeepMounted: Menu.Positioner.Props = {
	// @ts-expect-error - `keepMounted` should not be available
	keepMounted: true,
};

describe("Menu.Positioner", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	// The `render` and `setProps` run in React's async `act`, which flushes queued work in
	// a new task, where Floating UI has positioned the popup. The shim's `render` awaits only a
	// microtask, so these wrappers add the same one-task wait.
	const render: typeof renderComponent = async (Component, props) => {
		const result = await renderComponent(Component, props);
		await nextTask();
		await settle();
		return {
			...result,
			async rerender(next) {
				await result.rerender(next);
				await nextTask();
				await settle();
			},
		};
	};

	it("throws when rendered outside Menu.Portal", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuPartsPositionerMissingPortal)).rejects.toThrow(
				"Sohedra: <Menu.Positioner> must be placed within <Menu.Portal>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("enables lazy flipping for a filter menu", async () => {
		await render(MenuDeferredLazyFlipMenu, { filterable: true });

		// `'placement'` and not `true`: the filter menu locks the alignment as well as the side, so a
		// popup that flipped once does not jitter back while typing resizes it. Combobox stays on
		// `true` (side only), which is what it shipped with.
		expect(usePositionerSpy.mock.lastCall?.[0].lazyFlip).toBe("placement");
	});

	it("leaves lazy flipping off for a plain menu", async () => {
		await render(MenuDeferredLazyFlipMenu);

		expect(usePositionerSpy.mock.lastCall?.[0].lazyFlip).toBe(false);
	});

	it("closes an open submenu with a sibling reason when its controlled parent closes", async () => {
		const onSubmenuOpenChange =
			vi.fn<(open: boolean, details: MenuRootChangeEventDetails) => void>();

		const view = await render(MenuPartsPositionerSubmenuSibling, {
			onSubmenuOpenChange,
		});
		expect(page.getByTestId("submenu-popup").query()).not.toBe(null);

		await view.rerender({ open: false });
		await settle();

		await vi.waitFor(() => {
			expect(onSubmenuOpenChange.mock.lastCall?.[0]).toBe(false);
		});
		expect(onSubmenuOpenChange.mock.lastCall?.[1].reason).toBe("sibling-open");
	});

	it("closes an open submenu when the parent closes through its actions", async () => {
		const onSubmenuOpenChange =
			vi.fn<(open: boolean, details: MenuRootChangeEventDetails) => void>();
		const screen = await render(MenuDemo, {
			submenuProps: { onOpenChange: onSubmenuOpenChange },
		});

		await userEvent.click(page.getByTestId("trigger"));
		await userEvent.click(page.getByRole("menuitem", { name: "More" }));
		await expect.element(page.getByTestId("submenu-popup")).toBeInTheDocument();
		onSubmenuOpenChange.mockClear();

		screen.component.close();

		await expect.element(page.getByTestId("submenu-popup")).not.toBeInTheDocument();
		expect(onSubmenuOpenChange).toHaveBeenCalledTimes(1);
		expect(onSubmenuOpenChange.mock.calls[0]![0]).toBe(false);
		expect(onSubmenuOpenChange.mock.calls[0]![1].reason).toBe("imperative-action");
	});

	describe("prop: anchor", () => {
		function expectAtAnchorBottomStart(positioner: HTMLElement | SVGElement, anchor: Element) {
			const anchorPosition = anchor.getBoundingClientRect();
			expect(positioner.style.getPropertyValue("transform")).toBe(
				`translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
			);
		}

		it("should be placed near the specified element when a ref is passed", async () => {
			await render(MenuPartsPositionerAnchor, { props: { anchor: "element" } });

			const positioner = page.getByTestId("positioner").element();
			const anchor = page.getByTestId("anchor").element();

			await settle();

			expectAtAnchorBottomStart(positioner, anchor);
		});

		it("should be placed near the specified element when an element is passed", async () => {
			await render(MenuPartsPositionerAnchor, { props: { anchor: "element" } });

			const positioner = page.getByTestId("positioner").element();
			const anchor = page.getByTestId("anchor").element();

			await settle();

			expectAtAnchorBottomStart(positioner, anchor);
		});

		it("should be placed near the specified element when a function returning an element is passed", async () => {
			await render(MenuPartsPositionerAnchor, { props: { anchor: "function" } });

			const positioner = page.getByTestId("positioner").element();
			const anchor = page.getByTestId("anchor").element();

			await settle();

			expectAtAnchorBottomStart(positioner, anchor);
		});

		it("should be placed at the specified position", async () => {
			const boundingRect = {
				x: 200,
				y: 100,
				top: 100,
				left: 200,
				bottom: 100,
				right: 200,
				height: 0,
				width: 0,
				toJSON: () => {},
			};

			const virtualElement = { getBoundingClientRect: () => boundingRect };

			// `anchor` is also a mount option, so the props go under `props`.
			await render(MenuPartsPositionerAnchor, { props: { anchor: "virtual", virtualElement } });

			const positioner = page.getByTestId("positioner").element();
			expect(positioner.style.getPropertyValue("transform")).toBe(`translate(200px, 100px)`);
		});

		it("should accept a non-memoized function as an anchor", async () => {
			await render(MenuPartsPositionerAnchor, { props: { anchor: "inline-function" } });

			expect(page.getByTestId("positioner").element()).toBeInTheDocument();
			expect(page.getByRole("menuitem").elements()).toHaveLength(2);
		});

		it("should react to the anchor changing from a ref to undefined and back", async () => {
			await render(MenuPartsPositionerAnchor, { props: { anchor: "toggle" } });

			const positioner = page.getByTestId("positioner").element();
			const anchorElement = page.getByTestId("anchor").element();

			const setUndefinedButton = page.getByRole("button", { name: "undefined" }).element();
			const setRefButton = page.getByRole("button", { name: "ref" }).element();
			const trigger = page.getByRole("button", { name: "trigger" }).element();

			let anchorRect = anchorElement.getBoundingClientRect();
			await settle();
			expect(positioner.style.getPropertyValue("transform")).toBe(
				`translate(${anchorRect.left}px, ${anchorRect.bottom}px)`,
			);

			// Scripted clicks, as the original's: the open modal menu's backdrop covers the buttons. A
			// task passes after each, as after the original's click, for the position to compute.
			scriptedClick(setUndefinedButton);
			await nextTask();
			await settle();

			const triggerRect = trigger.getBoundingClientRect();
			expect(positioner.style.getPropertyValue("transform")).toBe(
				`translate(${Math.floor(triggerRect.left)}px, ${triggerRect.bottom}px)`,
			);

			scriptedClick(setRefButton);
			await nextTask();
			await settle();

			anchorRect = anchorElement.getBoundingClientRect();
			expect(positioner.style.getPropertyValue("transform")).toBe(
				`translate(${anchorRect.left}px, ${anchorRect.bottom}px)`,
			);
		});
	});

	describe("prop: keepMounted", () => {
		it("when keepMounted=true, should keep the content mounted when closed", async () => {
			await render(MenuPartsPositionerKeepMounted, { keepMounted: true });

			const trigger = page.getByRole("button", { name: "Toggle" }).element();

			expect(page.getByRole("menu", { includeHidden: true }).query()).not.toBe(null);
			expect(isInaccessible(page.getByRole("menu", { includeHidden: true }).element())).toBe(true);

			await userEvent.click(trigger, { delay: 20 });
			await vi.waitFor(() => {
				expect(page.getByRole("menu", { includeHidden: false }).query()).not.toBe(null);
			});
			expect(isInaccessible(page.getByRole("menu", { includeHidden: false }).element())).toBe(
				false,
			);

			await userEvent.click(trigger, { delay: 20 });
			await vi.waitFor(() => {
				expect(page.getByRole("menu", { includeHidden: true }).query()).not.toBe(null);
			});
			await vi.waitFor(() => {
				expect(isInaccessible(page.getByRole("menu", { includeHidden: true }).element())).toBe(
					true,
				);
			});
		});

		it("when keepMounted=false, should unmount the content when closed", async () => {
			await render(MenuPartsPositionerKeepMounted, { keepMounted: false });

			const trigger = page.getByRole("button", { name: "Toggle" }).element();

			expect(page.getByRole("menu", { includeHidden: true }).query()).toBe(null);

			await userEvent.click(trigger, { delay: 20 });
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("menu", { includeHidden: false }).query()).not.toBe(null);
			});
			expect(isInaccessible(page.getByRole("menu", { includeHidden: false }).element())).toBe(
				false,
			);

			await userEvent.click(trigger, { delay: 20 });
			await vi.waitFor(() => {
				expect(page.getByRole("menu", { includeHidden: true }).query()).toBe(null);
			});
		});
	});

	// The spy records each Positioner's options as it mounts, so its last call is the positioner
	// that mounted last: the one under test.
	describe("collision avoidance", () => {
		/** The collision avoidance the last mounted positioner resolves to. */
		async function resolvedCollisionAvoidance() {
			await expect.element(page.getByTestId("positioner")).toBeInTheDocument();
			const options = usePositionerSpy.mock.lastCall?.[0];
			return options?.collisionAvoidance ?? POSITIONER_DEFAULTS.collisionAvoidance;
		}

		it("uses the dropdown default for a context menu", async () => {
			usePositionerSpy.mockClear();
			await render(MenuPositionerCollision, { kind: "context-menu" });

			expect(await resolvedCollisionAvoidance()).toEqual(DROPDOWN_COLLISION_AVOIDANCE);
		});

		it("uses the dropdown default for a menubar menu", async () => {
			usePositionerSpy.mockClear();
			await render(MenuPositionerCollision, { kind: "menubar" });

			expect(await resolvedCollisionAvoidance()).toEqual(DROPDOWN_COLLISION_AVOIDANCE);
		});

		it("uses the popup default for a submenu", async () => {
			usePositionerSpy.mockClear();
			await render(MenuPositionerCollision, { kind: "submenu" });

			expect(await resolvedCollisionAvoidance()).toEqual(POSITIONER_DEFAULTS.collisionAvoidance);
		});

		it("uses the collisionAvoidance prop over the default", async () => {
			const collisionAvoidance = { side: "none", align: "none" } as const;
			usePositionerSpy.mockClear();
			await render(MenuPositionerCollision, {
				kind: "submenu",
				collisionAvoidance,
			});

			expect(await resolvedCollisionAvoidance()).toEqual(collisionAvoidance);
		});
	});
});
