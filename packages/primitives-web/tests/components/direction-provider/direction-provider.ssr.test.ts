// DirectionProvider's server HTML: its children with the direction, and no element of its own.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";

describe("DirectionProvider server render", () => {
	it("renders its children with the direction, and no element of its own", () => {
		const { body } = render(DirectionProviderDemo, { props: { direction: "rtl" } });
		expect(body.replace(/<!--[^>]*-->/g, "")).toBe('<span data-testid="direction">rtl</span>');
	});
});
