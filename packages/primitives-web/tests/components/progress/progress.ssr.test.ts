// What Progress's server HTML holds: the progress bar's role, value attributes and status on every
// part, the formatted value and the indicator's width, and nothing of a value while indeterminate.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import ProgressPage from "./fixtures/progress-page.svelte";

/** The page's server HTML without Svelte's hydration markers. */
function serverHtml(props: { value?: number | null } = {}) {
	return withoutHydrationMarkers(render(ProgressPage, { props }).body);
}

describe("Progress server render", () => {
	it("renders a progressing bar with its value attributes, formatted value and width", () => {
		const body = serverHtml({ value: 40 });
		expect(body).toMatch(
			/<div[^>]*aria-valuemax="100"[^>]*aria-valuemin="0"[^>]*aria-valuenow="40"/,
		);
		expect(body).toMatch(/aria-valuetext="40%"/);
		expect(body).toMatch(/role="progressbar"/);
		expect(body.match(/data-progressing=""/g)).toHaveLength(5);
		expect(body).toMatch(/<span[^>]*aria-hidden="true"[^>]*>40%<\/span>/);
		expect(body).toMatch(/width: 40%/);
	});

	it("renders an indeterminate bar without a value or a width", () => {
		const body = serverHtml({ value: null });
		expect(body).not.toMatch(/aria-valuenow/);
		expect(body).toMatch(/aria-valuetext="indeterminate progress"/);
		expect(body.match(/data-indeterminate=""/g)).toHaveLength(5);
		expect(body).not.toMatch(/width: [\d.]+%/);
	});

	it("renders the label with its id, and the progress bar named by it", () => {
		const body = serverHtml();
		const labelId = body.match(/<span[^>]*id="([^"]+)"[^>]*>Uploading<\/span>/)?.[1];
		expect(labelId).toBeTruthy();
		expect(body).toMatch(
			new RegExp(`<div[^>]*aria-labelledby="${labelId}"[^>]*role="progressbar"`),
		);
	});
});
