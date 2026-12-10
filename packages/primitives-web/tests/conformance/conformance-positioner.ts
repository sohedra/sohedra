// The suite every popup's Positioner runs (Select first): `sideOffset` and `alignOffset`, what an
// offset function reads after a flip and right to left, the rest at `collisionPadding`, the default
// side and collision avoidance, transform positioning (top/left in a Viewport), and axe.
import type {
	Align,
	CollisionAvoidance,
	OffsetFunction,
	Side,
} from "@sohedra/primitives-core/foundation/position";
import { flushSync, type Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { type AxeOptions, expectNoAxeViolations } from "../kit/kit-axe.js";
import ConformancePositionerHarness from "./fixtures/conformance-positioner-harness.svelte";

/** The Positioner's props the suite sets. */
export type PositionerConformanceProps = {
	"data-testid": string;
	side?: Side;
	align?: Align;
	sideOffset?: number | OffsetFunction;
	alignOffset?: number | OffsetFunction;
	collisionPadding?: number;
	collisionAvoidance?: CollisionAvoidance;
};

/** The props of a popup's parts the suite sets, which a member maps onto its fixture. */
export type PositionerConformanceParts = {
	root: { open: boolean };
	/** The element the positioner is anchored to. */
	trigger: { style: string };
	positioner: PositionerConformanceProps;
	popup: { style: string; "aria-label"?: string };
	/** Whether the popup's content sits in the component's Viewport part. */
	viewport: boolean;
};

/** Describes a popup's Positioner to the suite: its fixture and how the parts' props map onto it. */
export type PositionerConformanceSetup = {
	/**
	 * The popup from all its parts, its anchor first on the page (at the viewport's origin) and its
	 * Positioner centering the popup below the anchor.
	 */
	// oxlint-disable-next-line typescript/no-explicit-any -- each popup's fixture has its own props
	demo: Component<any>;
	/** Maps the parts' props onto the fixture's props. */
	props: (parts: PositionerConformanceParts) => Record<string, unknown>;
	/** Props that complete the popup the way a page would, and rules the fixture can't satisfy. */
	axe?: AxeOptions & { popupProps?: { "aria-label"?: string } };
	/**
	 * Whether the component has a Viewport part, inside which the positioner is placed with
	 * `top`/`left` instead of a transform.
	 */
	viewport?: boolean;
	/** The side the Positioner places the popup on when `side` isn't set. Default `"bottom"`. */
	defaultSide?: Side;
	/**
	 * The `collisionAvoidance` the Positioner uses when it isn't set: `"popup"` falls back to the
	 * perpendicular axis when neither side fits, `"dropdown"` doesn't. Default `"dropdown"`.
	 */
	defaultCollisionAvoidance?: "popup" | "dropdown";
};

/** What each `collisionAvoidance` default does to a popup that fits only beside its anchor. */
const collisionDefaults = {
	popup: { collisionAvoidance: { fallbackAxisSide: "end" }, side: /^right$/ },
	dropdown: { collisionAvoidance: { fallbackAxisSide: "none" }, side: /^(top|bottom)$/ },
} as const;

// The anchor sits at the viewport origin and the popup is centered below it, so the positioner
// starts at x = (anchorWidth - popupWidth) / 2 and y = anchorHeight.
const anchorWidth = 72;
const anchorHeight = 36;
const popupWidth = 52;
const popupHeight = 24;
const baselineX = (anchorWidth - popupWidth) / 2;
const baselineY = anchorHeight;

const triggerStyle = `width: ${anchorWidth}px; height: ${anchorHeight}px; box-sizing: border-box`;
const popupStyle = `width: ${popupWidth}px; height: ${popupHeight}px`;

const offsetCases = [
	{
		prop: "sideOffset",
		numberPosition: (offset: number) => ({ x: baselineX, y: baselineY + offset }),
		offsetFunction: ((data) => data.positioner.width + data.anchor.width) as OffsetFunction,
		functionPosition: { x: baselineX, y: baselineY + popupWidth + anchorWidth },
	},
	{
		prop: "alignOffset",
		numberPosition: (offset: number) => ({ x: baselineX + offset, y: baselineY }),
		offsetFunction: ((data) => data.positioner.width) as OffsetFunction,
		functionPosition: { x: baselineX + popupWidth, y: baselineY },
	},
] as const;

const callbackDataCases: Array<{
	description: string;
	positioner: Pick<PositionerConformanceProps, "side" | "align">;
	key: "side" | "align";
	direction: "ltr" | "rtl";
	expected: string;
}> = [
	{
		description: "the latest side after a flip",
		positioner: { side: "left" },
		key: "side",
		direction: "ltr",
		expected: "right",
	},
	{
		description: "the latest align after a flip",
		positioner: { side: "right", align: "start" },
		key: "align",
		direction: "ltr",
		expected: "end",
	},
	{
		description: "the logical side after a flip",
		positioner: { side: "inline-start" },
		key: "side",
		direction: "ltr",
		expected: "inline-end",
	},
	{
		description: "the logical side in RTL mode",
		positioner: { side: "inline-start" },
		key: "side",
		direction: "rtl",
		expected: "inline-start",
	},
];

type RenderOptions = {
	positioner?: Partial<PositionerConformanceProps>;
	popup?: { style?: string; "aria-label"?: string };
	open?: boolean;
	/** The text direction around the popup. */
	direction?: "ltr" | "rtl";
	/** The style of a wrapper around the fixture, for its place on the page. */
	style?: string;
	/** Whether the content starts in the Viewport part. */
	viewport?: boolean;
	/** Adds a "Toggle Viewport" button after the fixture, which mounts and unmounts the Viewport. */
	viewportToggle?: boolean;
};

/** Runs the positioner suite for the popup `name` (`"Select"`). */
export function describePositionerConformance(
	name: string,
	setup: () => PositionerConformanceSetup,
): void {
	function renderPositioner({
		positioner,
		popup,
		open = true,
		direction,
		style,
		viewport = false,
		viewportToggle = false,
	}: RenderOptions) {
		return render(ConformancePositionerHarness, {
			demo: setup().demo,
			toProps: (current: boolean, inViewport: boolean) =>
				setup().props({
					root: { open: current },
					trigger: { style: triggerStyle },
					positioner: { "data-testid": "positioner", ...positioner },
					popup: { ...popup, style: popup?.style ?? popupStyle },
					viewport: inViewport,
				}),
			open,
			viewport,
			viewportToggle,
			direction,
			style,
		});
	}

	const positioner = () => page.getByTestId("positioner");

	describe(`${name} positioner conformance`, () => {
		it("has no axe violations while positioned", async () => {
			await renderPositioner({ popup: setup().axe?.popupProps });
			await expect.poll(() => positioner().element().style.opacity).not.toBe("0");
			await expect.element(positioner()).toBeVisible();
			await expectNoAxeViolations(document.body, setup().axe);
		});

		describe.each(offsetCases)(
			"prop: $prop",
			({ prop, numberPosition, offsetFunction, functionPosition }) => {
				it("offsets the positioner when a number is specified", async () => {
					const offset = 7;
					await renderPositioner({ positioner: { [prop]: offset } });

					const { x, y } = numberPosition(offset);
					const element = positioner().element() as HTMLElement;
					await expect.poll(() => element.style.transform).toBe(`translate(${x}px, ${y}px)`);
					expect(element.getBoundingClientRect()).toMatchObject({ x, y });
				});

				it("offsets the positioner when a function is specified", async () => {
					await renderPositioner({ positioner: { [prop]: offsetFunction } });

					const { x, y } = functionPosition;
					const element = positioner().element() as HTMLElement;
					await expect.poll(() => element.style.transform).toBe(`translate(${x}px, ${y}px)`);
					expect(element.getBoundingClientRect()).toMatchObject({ x, y });
				});

				it.each(callbackDataCases)(
					"reads $description inside the function",
					async ({ positioner: placement, key, direction, expected }) => {
						let value = "none";
						const read: OffsetFunction = (data) => {
							value = data[key];
							return 0;
						};
						await renderPositioner({ positioner: { ...placement, [prop]: read }, direction });

						await expect.poll(() => value).toBe(expected);
						await expect.element(positioner()).toHaveAttribute(`data-${key}`, expected);
					},
				);
			},
		);

		it("rests exactly at collisionPadding from the colliding edge", async () => {
			const collisionPadding = 12;
			const screen = await renderPositioner({
				open: false,
				positioner: {
					side: "bottom",
					sideOffset: 8,
					collisionPadding,
					collisionAvoidance: { fallbackAxisSide: "none" },
				},
				popup: { style: "width: 200px; height: 1000px; max-height: var(--available-height)" },
				// The anchor near the bottom, so the bottom-side popup flips to the top and collides
				// with the viewport's top edge.
				style: "position: fixed; bottom: 8px; left: 16px",
			});
			screen.component.setOpen(true);
			flushSync();

			await expect.element(positioner()).toHaveAttribute("data-side", "top");
			// The flip's bias to the preferred side doesn't leak into the resting position: the popup
			// sits exactly `collisionPadding` from the top edge, not a pixel more.
			await expect
				.poll(() => Math.round(positioner().element().getBoundingClientRect().top))
				.toBe(collisionPadding);
		});

		it("places the popup on the default side when it fits", async () => {
			await renderPositioner({ style: "position: fixed; top: 200px; left: 200px" });

			await expect.poll(() => positioner().element().style.opacity).not.toBe("0");
			expect(positioner().element()).toHaveAttribute("data-side", setup().defaultSide ?? "bottom");
		});

		describe("prop: collisionAvoidance", () => {
			// The popup fits neither above nor below the anchor, but beside it: only a fallback to the
			// perpendicular axis moves it to the side.
			const renderTallPopup = (collisionAvoidance?: CollisionAvoidance) =>
				renderPositioner({
					positioner: { side: "bottom", ...(collisionAvoidance && { collisionAvoidance }) },
					popup: { style: `width: ${popupWidth}px; height: 75vh` },
					style: "position: fixed; top: 50%; left: 16px",
				});

			it("uses the component's default when the prop is not set", async () => {
				const fallback = collisionDefaults[setup().defaultCollisionAvoidance ?? "dropdown"];
				await renderTallPopup();

				await expect.poll(() => positioner().element().style.opacity).not.toBe("0");
				expect(positioner().element().getAttribute("data-side")).toMatch(fallback.side);
			});

			it("uses the prop over the default", async () => {
				const other =
					collisionDefaults[setup().defaultCollisionAvoidance === "popup" ? "dropdown" : "popup"];
				await renderTallPopup(other.collisionAvoidance);

				await expect.poll(() => positioner().element().style.opacity).not.toBe("0");
				expect(positioner().element().getAttribute("data-side")).toMatch(other.side);
			});
		});

		it("uses transform positioning without Viewport", async () => {
			await renderPositioner({});

			await expect
				.poll(() => (positioner().element() as HTMLElement).style.transform)
				.toBe(`translate(${baselineX}px, ${baselineY}px)`);
		});

		it.runIf(setup().viewport)("uses top/left positioning with Viewport", async () => {
			await renderPositioner({ viewport: true });

			const element = positioner().element() as HTMLElement;
			await expect.poll(() => element.style.opacity).not.toBe("0");
			await expect.element(positioner()).toBeVisible();
			expect(element.style.transform).toBe("");
			// A pass can measure the popup before it has a size, so wait for the final coordinates.
			await expect.poll(() => element.style.left).toBe(`${baselineX}px`);
			await expect.poll(() => element.style.top).toBe(`${baselineY}px`);
		});

		it.runIf(setup().viewport)(
			"updates positioning when Viewport mounts and unmounts",
			async () => {
				await renderPositioner({ viewportToggle: true });
				const element = positioner().element() as HTMLElement;
				// A script's click: the open popup may lie over the button, and the press isn't the case.
				const toggle = () =>
					(page.getByRole("button", { name: "Toggle Viewport" }).element() as HTMLElement).click();

				await expect
					.poll(() => element.style.transform)
					.toBe(`translate(${baselineX}px, ${baselineY}px)`);

				toggle();
				await expect.poll(() => element.style.transform).toBe("");
				await expect.poll(() => element.style.top).toBe(`${baselineY}px`);

				toggle();
				await expect
					.poll(() => element.style.transform)
					.toBe(`translate(${baselineX}px, ${baselineY}px)`);
			},
		);
	});
}
