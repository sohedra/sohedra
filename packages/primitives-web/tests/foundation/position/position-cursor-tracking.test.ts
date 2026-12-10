// A Tooltip following the pointer (`trackCursorAxis`): the reference its moves give, per axis, the
// page's listener while open, teardown, and an app closing a focus-opened tooltip. Moves are events
// at the case's points (some off the page or over a mocked box); buttons are pressed by script.
import type { Coords } from "@floating-ui/dom";
import type { TooltipStore } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import PositionCursorTooltipControlled from "./fixtures/position-cursor-tooltip-controlled.svelte";
import PositionCursorTooltip from "./fixtures/position-cursor-tooltip.svelte";

/** A click on the button with `testId`, without the pointer moving there. */
function clickWithoutPointer(testId: string) {
	dispatch(page.getByTestId(testId), "click");
}

describe("cursor tracking", () => {
	let store: TooltipStore<unknown, WebTypes> | undefined;
	const onStore = (value: TooltipStore<unknown, WebTypes>) => {
		store = value;
	};

	function readRect() {
		const reference = (store?.positionReference ?? page.getByTestId("reference").element()) as {
			getBoundingClientRect(): DOMRect;
		};
		return reference.getBoundingClientRect();
	}

	function expectLocation({ x, y }: Coords) {
		const rect = readRect();
		expect(rect.x).toBe(x);
		expect(rect.y).toBe(y);
		expect(rect.width).toBe(0);
		expect(rect.height).toBe(0);
	}

	function expectRect({ x, y, width, height }: DOMRectInit) {
		const rect = readRect();
		expect(rect.x).toBe(x);
		expect(rect.y).toBe(y);
		expect(rect.width).toBe(width);
		expect(rect.height).toBe(height);
	}

	function mockRect(element: Element, getRect: () => DOMRectInit) {
		element.getBoundingClientRect = () => {
			const { x = 0, y = 0, width = 0, height = 0 } = getRect();
			return {
				x,
				y,
				width,
				height,
				top: y,
				right: x + width,
				bottom: y + height,
				left: x,
				toJSON: () => {},
			};
		};
	}

	const mouseMove = (target: EventTarget, clientX: number, clientY: number) =>
		dispatch(target, "mousemove", { clientX, clientY });

	it("uses trigger element when dom reference is missing", async () => {
		await render(PositionCursorTooltip, { trackCursorAxis: "x", onStore });

		const reference = page.getByTestId("reference").element();
		mockRect(reference, () => ({ x: 10, y: 50, width: 0, height: 0 }));

		await settle();

		dispatch(reference, "mousemove", {
			clientX: 200,
			clientY: 300,
		});

		await settle();

		expectLocation({ x: 200, y: 50 });
	});

	it("renders at mouse event coords", async () => {
		await render(PositionCursorTooltip, { onStore });

		await settle();

		mouseMove(page.getByTestId("reference").element(), 500, 500);

		await settle();

		expectLocation({ x: 500, y: 500 });

		mouseMove(page.getByTestId("reference").element(), 1000, 1000);

		await settle();

		expectLocation({ x: 1000, y: 1000 });

		// Window listener isn't registered unless the floating element is open.
		mouseMove(window, 700, 700);

		await settle();

		expectLocation({ x: 1000, y: 1000 });

		clickWithoutPointer("toggle");
		await settle();

		mouseMove(page.getByTestId("reference").element(), 700, 700);
		await settle();

		expectLocation({ x: 700, y: 700 });

		mouseMove(document.body, 0, 0);
		await settle();

		expectLocation({ x: 0, y: 0 });
	});

	it("cleans up window listener when closing or disabling", async () => {
		const screen = await render(PositionCursorTooltip, { onStore });

		clickWithoutPointer("toggle");

		mouseMove(page.getByTestId("reference").element(), 500, 500);
		await settle();

		clickWithoutPointer("toggle");

		mouseMove(document.body, 0, 0);
		await settle();

		expectLocation({ x: 500, y: 500 });

		clickWithoutPointer("toggle");

		mouseMove(document.body, 500, 500);
		await settle();

		expectLocation({ x: 500, y: 500 });

		await screen.rerender({ trackCursorAxis: "none" });

		mouseMove(document.body, 0, 0);
		await settle();

		expectRect({ x: 0, y: 0, width: 0, height: 0 });
	});

	it("clears virtual references on unmount without retaining a stale DOM reference", async () => {
		const screen = await render(PositionCursorTooltip, { onStore });
		const reference = page.getByTestId("reference").element();
		const virtualReference = {
			getBoundingClientRect: () => reference.getBoundingClientRect(),
		};

		store!.setPositionReference(virtualReference);

		await screen.rerender({ trackCursorAxis: "none" });
		await settle();

		expect(store!.positionReference).toBe(null);

		store!.setPositionReference(virtualReference);
		await screen.unmount();

		expect(store!.positionReference).toBe(null);
	});

	it("axis y", async () => {
		await render(PositionCursorTooltip, { trackCursorAxis: "y", onStore });

		clickWithoutPointer("toggle");

		mouseMove(page.getByTestId("reference").element(), 500, 500);
		await settle();

		expectLocation({ x: 0, y: 500 });
	});

	it.each([
		{
			axis: "x",
			atCursor: { x: 500, y: 20, width: 0, height: 40 },
			afterReferenceMoves: { x: 550, y: 70, width: 0, height: 40 },
		},
		{
			axis: "y",
			atCursor: { x: 10, y: 500, width: 30, height: 0 },
			afterReferenceMoves: { x: 60, y: 550, width: 30, height: 0 },
		},
	] as const)(
		"keeps the reference size on the untracked axis when tracking $axis",
		async ({ axis, atCursor, afterReferenceMoves }) => {
			await render(PositionCursorTooltip, { trackCursorAxis: axis, onStore });

			const reference = page.getByTestId("reference").element();
			let referenceRect = { x: 10, y: 20, width: 30, height: 40 };

			mockRect(reference, () => referenceRect);

			mouseMove(reference, 500, 500);
			await settle();

			expectRect(atCursor);

			// Opening re-reads the same virtual element as an auto-update. The open wasn't a hover,
			// so the cursor point keeps its offset from the reference instead of snapping back.
			referenceRect = { x: 60, y: 70, width: 30, height: 40 };

			clickWithoutPointer("toggle");
			await settle();

			expectRect(afterReferenceMoves);
		},
	);

	it("removes window listener when cursor lands on floating element", async () => {
		await render(PositionCursorTooltip, { onStore });

		clickWithoutPointer("toggle");

		mouseMove(page.getByTestId("reference").element(), 500, 500);

		mouseMove(page.getByTestId("floating").element(), 500, 500);

		await settle();

		mouseMove(document.body, 0, 0);

		expectLocation({ x: 500, y: 500 });
	});

	it("reattaches window listener after cursor returns from floating element to reference", async () => {
		await render(PositionCursorTooltip, { onStore });

		clickWithoutPointer("toggle");

		mouseMove(page.getByTestId("reference").element(), 500, 500);

		mouseMove(page.getByTestId("floating").element(), 500, 500);

		await settle();

		mouseMove(document.body, 0, 0);

		expectLocation({ x: 500, y: 500 });

		mouseMove(page.getByTestId("reference").element(), 600, 700);
		await settle();

		// Reapply deterministic coordinates after the effect attaches the window listener.
		// A real browser cursor can emit an unrelated move while the effect is flushing.
		mouseMove(page.getByTestId("reference").element(), 600, 700);

		expectLocation({ x: 600, y: 700 });

		mouseMove(document.body, 100, 200);

		await settle();
		expectLocation({ x: 100, y: 200 });
	});

	it("restores the DOM reference when opened by a non-mouse event", async () => {
		await render(PositionCursorTooltip, { openWithFocusEvent: true, onStore });

		const reference = page.getByTestId("reference").element();

		mockRect(reference, () => ({ x: 10, y: 20, width: 30, height: 40 }));

		mouseMove(reference, 500, 500);
		await settle();

		expectLocation({ x: 500, y: 500 });

		clickWithoutPointer("toggle");
		await settle();

		expectRect({ x: 10, y: 20, width: 30, height: 40 });

		mouseMove(document.body, 100, 200);

		mouseMove(reference, 300, 400);
		await settle();

		expectRect({ x: 10, y: 20, width: 30, height: 40 });
	});
});

describe("cursor tracking after the app closed a focus-opened tooltip", () => {
	let store: TooltipStore<unknown, WebTypes> | undefined;
	const onStore = (value: TooltipStore<unknown, WebTypes>) => {
		store = value;
	};

	function readRect() {
		const reference = (store?.positionReference ?? page.getByTestId("reference").element()) as {
			getBoundingClientRect(): DOMRect;
		};
		return reference.getBoundingClientRect();
	}

	function mockRect(element: Element, rect: DOMRectInit) {
		const { x = 0, y = 0, width = 0, height = 0 } = rect;
		element.getBoundingClientRect = () => ({
			x,
			y,
			width,
			height,
			top: y,
			right: x + width,
			bottom: y + height,
			left: x,
			toJSON: () => {},
		});
	}

	async function setup() {
		const screen = await render(PositionCursorTooltipControlled, { onStore });
		const reference = page.getByTestId("reference").element();
		mockRect(reference, { x: 10, y: 20, width: 30, height: 40 });
		clickWithoutPointer("focus-open");
		await settle();
		return {
			reference,
			setOpen: async (open: boolean) => {
				screen.component.setOpen(open);
				await settle();
				await settle();
			},
		};
	}

	it("takes the pointer's position over the trigger once the app closed it", async () => {
		const { reference, setOpen } = await setup();
		expect(store?.popup.open).toBe(true);
		expect(readRect()).toMatchObject({ x: 10, y: 20, width: 30, height: 40 });

		await setOpen(false);
		expect(store?.popup.open).toBe(false);

		dispatch(reference, "mousemove", { clientX: 300, clientY: 400 });
		await settle();

		expect(readRect()).toMatchObject({ x: 300, y: 400, width: 0, height: 0 });
	});

	it("leaves a focus-opened tooltip at its trigger while it is open", async () => {
		const { reference } = await setup();
		expect(store?.popup.open).toBe(true);

		dispatch(reference, "mousemove", { clientX: 300, clientY: 400 });
		await settle();

		expect(readRect()).toMatchObject({ x: 10, y: 20, width: 30, height: 40 });
	});
});
