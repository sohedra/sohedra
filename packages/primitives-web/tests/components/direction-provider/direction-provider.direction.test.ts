// What useDirection reads: `ltr` outside a DirectionProvider and without a direction, else the
// provider's direction, which `current` follows when it changes.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";
import DirectionProviderProbe from "./fixtures/direction-provider-probe.svelte";

describe("DirectionProvider", () => {
	it("defaults useDirection to ltr outside a provider", async () => {
		const screen = await render(DirectionProviderProbe);

		await expect.element(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});

	it("provides the configured direction to descendants", async () => {
		const screen = await render(DirectionProviderDemo, { direction: "rtl" });

		await expect.element(screen.getByTestId("direction")).toHaveTextContent("rtl");

		await screen.rerender({ direction: "ltr" });

		await expect.element(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});

	it("defaults to ltr without a direction", async () => {
		const screen = await render(DirectionProviderDemo, {});

		await expect.element(screen.getByTestId("direction")).toHaveTextContent("ltr");
	});
});
