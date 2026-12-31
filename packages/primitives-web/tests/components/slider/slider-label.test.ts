// Slider.Label: a click focuses the thumb it names, in the light DOM or a shadow root, and does
// nothing without a thumb or outside a document.

import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import SliderLabelInField from "./fixtures/slider-label-in-field.svelte";
import SliderLabelRender from "./fixtures/slider-label-render.svelte";

describe("Slider.Label", () => {
	it("focuses the registered thumb when composed within a Field", async () => {
		const screen = await render(SliderLabelInField, { unrelated: true });

		await userEvent.click(screen.getByTestId("label").element());

		await expect.element(screen.getByRole("slider", { name: "Volume" })).toHaveFocus();
		await expect.element(screen.getByRole("slider", { name: "Unrelated range" })).not.toHaveFocus();
	});

	it("focuses the thumb in its shadow root when the outer document has a matching ID", async () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const container = document.createElement("div");
		shadowRoot.appendChild(container);
		const unrelatedControl = document.body.appendChild(document.createElement("input"));
		unrelatedControl.setAttribute("aria-label", "Unrelated control");
		document.body.appendChild(host);

		const app = mount(SliderLabelInField, { target: container, props: {} });
		flushSync();
		try {
			const thumb = page
				.elementLocator(container)
				.getByRole("slider", { name: "Volume" })
				.element();
			expect(thumb.id).not.toBe("");
			unrelatedControl.id = thumb.id;

			await userEvent.click(page.elementLocator(container).getByText("Volume"));

			expect(shadowRoot.activeElement).toBe(thumb);
			await expect.element(unrelatedControl).not.toHaveFocus();
		} finally {
			await unmount(app);
			host.remove();
			unrelatedControl.remove();
		}
	});

	it("does nothing when a Field slider has no thumb to focus", async () => {
		const screen = await render(SliderLabelInField, { thumb: false });

		await userEvent.click(screen.getByTestId("label").element());

		await expect.element(document.body).toHaveFocus();
	});

	it("focuses a thumb in the light DOM from a label in a shadow root", async () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const container = document.createElement("div");
		shadowRoot.appendChild(container);
		document.body.appendChild(host);

		try {
			const screen = await render(SliderLabelInField, {
				unrelated: true,
				labelPortal: container,
			});

			try {
				await userEvent.click(page.elementLocator(container).getByText("Volume"));

				await expect.element(screen.getByRole("slider").elements()[1]!).toHaveFocus();
			} finally {
				await screen.unmount();
			}
		} finally {
			host.remove();
		}
	});

	it("does not throw when the label is clicked in a detached app", async () => {
		const container = document.createElement("div");

		const app = mount(SliderLabelInField, { target: container, props: {} });
		flushSync();

		const errors: ErrorEvent[] = [];
		function handleError(event: ErrorEvent) {
			event.preventDefault();
			errors.push(event);
		}
		window.addEventListener("error", handleError);

		try {
			// Locators search the page only: the label is found in the detached container itself.
			container.querySelector<HTMLElement>('[data-testid="label"]')!.click();
			await settle();

			expect(errors).toHaveLength(0);
		} finally {
			window.removeEventListener("error", handleError);
			await unmount(app);
		}
	});

	describe("prop: render", () => {
		it("labels the thumb with the id of its render element", async () => {
			await render(SliderLabelRender, { id: "custom" });

			await expect.element(page.getByText("Volume")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("slider")).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(SliderLabelRender, { removeId: true });

			await expect.element(page.getByText("Volume")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("slider")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
