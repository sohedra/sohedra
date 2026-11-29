// CSPProvider's server HTML: it renders no element of its own, so the tree inside it renders as
// it would without one.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import CspProviderDemo from "./fixtures/csp-provider-demo.svelte";

const withoutMarkers = (html: string) => html.replace(/<!--[^>]*-->/g, "");

describe("CSPProvider server render", () => {
	it("renders the tree inside it as without a provider, and no element of its own", () => {
		const inside = render(CspProviderDemo, { props: { providerProps: { nonce: "abc" } } });
		const outside = render(CspProviderDemo);
		expect(withoutMarkers(inside.body)).toBe(withoutMarkers(outside.body));
	});
});
