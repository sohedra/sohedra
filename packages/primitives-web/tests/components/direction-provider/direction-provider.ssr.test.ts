// DirectionProvider's server HTML: its children with the direction, and no element of its own.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import DirectionProviderDemo from "./fixtures/direction-provider-demo.svelte";

describe("DirectionProvider server render", () => {
	it("renders its children with the direction, and no element of its own", () => {
		const { body } = render(DirectionProviderDemo, { props: { direction: "rtl" } });
		expect(withoutHydrationMarkers(body)).toBe('<span data-testid="direction">rtl</span>');
	});
});
