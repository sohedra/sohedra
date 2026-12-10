// What Button's server HTML holds: a native button's `type` and `disabled`, `aria-disabled` and the
// tab index where it stays focusable, a non-native element's role, and `data-disabled`.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ButtonPage from "./fixtures/button-page.svelte";

describe("Button server render", () => {
	it("renders each form with its button semantics", () => {
		const { body } = render(ButtonPage);
		const [save, disabled, focusable, span, spanDisabled] =
			body.match(/<(?:button|span)\b[^>]*>/g) ?? [];
		expect(save).toMatch(/type="button"/);
		expect(save).not.toMatch(/disabled/);
		expect(disabled).toMatch(/ disabled/);
		expect(disabled).toMatch(/data-disabled/);
		expect(focusable).toMatch(/aria-disabled="true"/);
		expect(focusable).toMatch(/tabindex="0"/);
		expect(focusable).not.toMatch(/ disabled(?:=|>| )/);
		expect(span).toMatch(/role="button"/);
		expect(span).toMatch(/tabindex="0"/);
		expect(spanDisabled).toMatch(/aria-disabled="true"/);
		expect(spanDisabled).toMatch(/tabindex="-1"/);
	});
});
