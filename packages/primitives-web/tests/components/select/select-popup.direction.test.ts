// Select.Popup aligned with its trigger in each text direction a DirectionProvider gives: the
// selected item's text on the value's inline start in left-to-right and inline end in
// right-to-left, the popup itself without item text, and a docs-style right-to-left layout.
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import SelectAlignedText from "./fixtures/select-aligned-text.svelte";
import SelectRtlAlignment from "./fixtures/select-rtl-alignment.svelte";

const LTR_TRIGGER =
	"width: 160px; display: flex; justify-content: flex-start; padding-inline-start: 12px; padding-inline-end: 28px";
const RTL_TRIGGER =
	"width: 160px; display: flex; justify-content: flex-end; padding-inline-start: 28px; padding-inline-end: 12px";

const rect = (testId: string) => page.getByTestId(testId).element().getBoundingClientRect();

async function expectAligned(edge: "left" | "right") {
	await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
	await expect.poll(() => Math.abs(rect("value")[edge] - rect("item-text")[edge])).toBeLessThan(1);
}

describe("Select.Popup", () => {
	it("aligns the selected item with the trigger inline start in ltr", async () => {
		await render(SelectAlignedText, {
			dir: "ltr",
			triggerStyle: LTR_TRIGGER,
			popupStyle: "width: 180px; max-height: none",
			itemTextStyle: "padding-inline-start: 24px; padding-inline-end: 8px",
		});
		await expectAligned("left");
	});

	it("aligns the selected item with the trigger inline start in ltr when popup padding shifts the item text", async () => {
		await render(SelectAlignedText, {
			dir: "ltr",
			triggerStyle: LTR_TRIGGER,
			popupStyle:
				"width: 220px; max-height: none; box-sizing: border-box; border: 4px solid transparent; padding-inline-start: 20px; padding-inline-end: 12px",
			itemTextStyle: "padding-inline-start: 24px; padding-inline-end: 8px",
		});
		await expectAligned("left");
	});

	it("aligns the selected item with the trigger inline end in rtl", async () => {
		await render(SelectAlignedText, {
			dir: "rtl",
			triggerStyle: RTL_TRIGGER,
			popupStyle: "width: 180px; max-height: none",
			itemTextStyle: "padding-inline-start: 8px; padding-inline-end: 24px",
		});
		await expectAligned("right");
	});

	it("aligns the popup with the trigger inline end in rtl when no selected item text is available", async () => {
		await render(SelectAlignedText, {
			dir: "rtl",
			wrapperStyle: "width: 280px; margin-left: 100px; min-height: 600px; padding-top: 96px",
			defaultValue: null,
			valueText: null,
			placeholder: "اختر لهجة",
			triggerStyle: RTL_TRIGGER,
			popupStyle: "width: 180px; max-height: none",
			withItemText: false,
		});
		await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
		await expect
			.poll(() => Math.abs(rect("trigger").right - rect("positioner").right))
			.toBeLessThan(1);
	});

	describe("rtl alignment", () => {
		const RTL_FIXTURE_CSS = `
			.rtlFixtureRoot {
				width: 240px;
				margin-left: 100px;
				padding-top: 96px;
				direction: rtl;
			}

			.rtlFixtureTrigger {
				box-sizing: border-box;
				display: flex;
				justify-content: flex-end;
				height: 2.5rem;
				width: 160px;
				padding-inline-start: 28px;
				padding-inline-end: 12px;
				font-size: 1rem;
				line-height: 1.5rem;
				direction: rtl;
			}

			.rtlFixturePositioner,
			.rtlFixturePopup,
			.rtlFixtureItem {
				direction: rtl;
			}

			.rtlFixturePopup {
				box-sizing: border-box;
				min-width: var(--anchor-width);
			}

			.rtlFixturePopup[data-side='none'] {
				min-width: calc(var(--anchor-width) + 1rem);
			}

			.rtlFixtureList {
				padding-block: 0.25rem;
				max-height: var(--available-height);
			}

			.rtlFixtureItem {
				box-sizing: border-box;
				padding-block: 0.5rem;
				padding-inline-start: 1rem;
				padding-inline-end: 0.625rem;
				display: grid;
				gap: 0.5rem;
				align-items: center;
				grid-template-columns: 0.75rem 1fr;
			}

			[data-side='none'] .rtlFixtureItem {
				padding-inline-start: 3rem;
			}

			.rtlFixtureIndicator {
				grid-column: 1;
			}

			.rtlFixtureText {
				grid-column: 2;
			}
		`;

		// The fixture's classes are styled from the document's head, as a page's stylesheet would.
		function addStylesheet() {
			const style = document.head.appendChild(document.createElement("style"));
			style.textContent = RTL_FIXTURE_CSS;
			onTestFinished(() => style.remove());
		}

		it("aligns the selected item with the trigger inline end on first open in the docs-style rtl layout", async () => {
			addStylesheet();
			const screen = await render(SelectRtlAlignment, { defaultValue: "selected" });
			await userEvent.click(screen.getByRole("combobox"));

			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			await expect
				.poll(() => Math.abs(rect("value").right - rect("item-text").right))
				.toBeLessThan(1);
		});

		it("seeds anchor width from the custom anchor on first open", async () => {
			addStylesheet();
			const screen = await render(SelectRtlAlignment, {
				defaultValue: "selected",
				anchored: true,
				anchorStyle: "width: 240px",
			});
			await userEvent.click(screen.getByRole("combobox"));

			const positioner = page.getByTestId("positioner");
			await expect.element(positioner).toHaveAttribute("data-side", "none");
			await expect
				.poll(() => (positioner.element() as HTMLElement).style.getPropertyValue("--anchor-width"))
				.toBe("240px");
		});
	});
});
