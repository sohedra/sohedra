// What Avatar's server HTML holds: the fallback and no preloaded image (the server can't know it
// loaded), and with `keepMounted` the image too, hidden from assistive technology.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import { withoutHydrationMarkers } from "../../kit/kit-markup.js";
import AvatarCached from "./fixtures/avatar-cached.svelte";

const SRC = "avatar.png";

/** The avatar's server HTML without Svelte's hydration markers. */
function serverHtml(keepMounted: boolean) {
	return withoutHydrationMarkers(render(AvatarCached, { props: { keepMounted, src: SRC } }).body);
}

describe("Avatar server render", () => {
	it("renders the fallback and leaves a preloaded image out", () => {
		const body = serverHtml(false);
		expect(body).not.toMatch(/<img/);
		expect(body).toMatch(/^<span>\s*<span>JD<\/span><\/span>$/);
	});

	it("renders a kept-mounted image with its source, hidden, beside the fallback", () => {
		const body = serverHtml(true);
		const image = /<img[^>]*>/.exec(body)?.[0] ?? "";
		// No load has started on the server: the status is idle, not loading.
		expect(image).not.toMatch(/data-loading/);
		expect(image).toMatch(/aria-hidden="true"/);
		expect(image).toMatch(/alt="Jane Doe"/);
		expect(image).toMatch(/src="avatar\.png"/);
		expect(body).toMatch(/<span>JD<\/span>/);
	});
});
