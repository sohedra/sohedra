// Slider's server HTML on the page and its hydration: thumbs placed before hydration, the edge
// alignment's pre-hydration script with the last thumb, the server's ids kept, the label linked, a
// key moving the value and the page's own number format once hydrated.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
	elementWithText,
	formattedOnServerAs,
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import SliderPage from "./fixtures/slider-page.svelte";

const LAYOUT = new URL("./fixtures/slider-server-layout.svelte", import.meta.url);
const PAGE = new URL("./fixtures/slider-page.svelte", import.meta.url);

describe("Slider hydration", () => {
	describe("server-side rendering", () => {
		it("places a single thumb from the server HTML", async () => {
			const container = serverHtmlOnPage(await renderOnServer(LAYOUT, { defaultValue: 30 }));
			const screen = page.elementLocator(container);

			expect(getComputedStyle(screen.getByTestId("thumb").element()).getPropertyValue("left")).toBe(
				"30px",
			);
		});

		it("renders the inline pre-hydration script for edge-aligned thumbs", async () => {
			const container = serverHtmlOnPage(
				await renderOnServer(LAYOUT, { defaultValue: 30, thumbAlignment: "edge" }),
			);

			// The test page has scripts of its own: look in the rendered HTML only.
			expect(container.querySelector("script")).not.toBe(null);
		});

		it("renders a single pre-hydration script with the last thumb", async () => {
			const container = serverHtmlOnPage(
				await renderOnServer(LAYOUT, {
					defaultValue: [30, 40],
					thumbAlignment: "edge",
					indicator: false,
				}),
			);
			const screen = page.elementLocator(container);

			const scripts = container.querySelectorAll("script");
			expect(scripts).toHaveLength(1);

			// The script must render with the last thumb so all preceding thumbs are already in the DOM.
			const thumbs = screen.getByTestId("thumb").elements();
			expect(thumbs[thumbs.length - 1]!.contains(scripts[0]!)).toBe(true);
		});

		it("places each of a range's thumbs from the server HTML", async () => {
			const container = serverHtmlOnPage(
				await renderOnServer(LAYOUT, { defaultValue: [30, 40], indicator: false }),
			);
			const screen = page.elementLocator(container);

			const [thumb0, thumb1] = screen.getByTestId("thumb").elements();

			expect(getComputedStyle(thumb0!).getPropertyValue("left")).toBe("30px");
			expect(getComputedStyle(thumb1!).getPropertyValue("left")).toBe("40px");
		});
	});

	it("names every thumb's input in the output once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, { range: true }));
		hydrateOnPage(container, SliderPage, { range: true });

		const [first, second] = page.elementLocator(container).getByRole("slider").elements();
		await expect
			.element(container.querySelector("output")!)
			.toHaveAttribute("for", `${first!.id} ${second!.id}`);
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE, { range: true });
		const { before, after } = ssrHydration(SliderPage, { range: true }, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});

	it("links the label once hydrated, and a key moves the server's thumb", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const input = container.querySelector<HTMLInputElement>('input[type="range"]')!;
		expect(input).not.toHaveAttribute("aria-labelledby");

		hydrateOnPage(container, SliderPage, {});

		const slider = page.elementLocator(container).getByRole("slider", { name: "Volume" });
		await expect.element(slider).toHaveAttribute("aria-valuenow", "40");
		expect(slider.element()).toBe(input);

		await userEvent.click(page.elementLocator(container).getByText("Volume", { exact: true }));
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(slider).toHaveAttribute("aria-valuenow", "41");
		expect(input.value).toBe("41");
	});

	it("shows the page's own format of a value a server formatted in another locale", async () => {
		const format = { maximumFractionDigits: 1 };
		const props = { defaultValue: 1000, max: 2000, format };
		const browser = new Intl.NumberFormat(undefined, format).format(1000);
		const server = new Intl.NumberFormat("de-DE", format).format(1000);
		const html = await renderOnServer(PAGE, props);
		// The test server formats as the page does; the HTML is made to read as a German server's.
		expect(html).toContain(`>${browser}<`);
		const container = serverHtmlOnPage(formattedOnServerAs(html, browser, server));
		const value = elementWithText(container, server);

		hydrateOnPage(container, SliderPage, props);

		// The server's text node is kept, and shows the page's format.
		await expect.poll(() => value.textContent).toBe(browser);
		expect(container.contains(value)).toBe(true);
		await expect
			.element(page.elementLocator(container).getByRole("slider"))
			.toHaveAttribute("aria-valuetext", browser);
	});
});
