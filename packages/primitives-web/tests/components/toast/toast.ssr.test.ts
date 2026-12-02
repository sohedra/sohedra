// What Toast's server HTML holds: nothing inside the Portal, and a fixed toast with all its parts.
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ToastEmpty from "./fixtures/toast-empty.svelte";
import ToastStatic from "./fixtures/toast-static.svelte";

/** The elements of `body` as `<tag attr="value" …>` strings, without Svelte's comments. */
function openingTags(body: string) {
	return body.match(/<[a-z][^>]*>/g) ?? [];
}

describe("empty toast tree server render", () => {
	it("renders nothing inside the Portal", () => {
		const { body } = render(ToastEmpty);
		expect(openingTags(body)).toEqual([]);
	});
});

describe("static toast server render", () => {
	it("renders the toast with its title, description, close and action", () => {
		const { body } = render(ToastStatic);
		const tags = openingTags(body);
		const tag = (testId: string) => tags.find((t) => t.includes(`data-testid="${testId}"`));

		expect(tag("viewport")).toMatch(/^<div /);
		expect(tag("root")).toMatch(/^<div /);
		expect(tag("root")).toContain('role="dialog"');
		expect(tag("title")).toMatch(/^<h2 /);
		expect(tag("description")).toMatch(/^<p /);
		expect(tag("close")).toMatch(/^<button /);
		expect(tag("action")).toMatch(/^<button /);
		expect(tag("action")).toContain('id="action"');
		expect(body).toContain("Static title");
		expect(body).toContain("Static description");
		expect(body).toContain("Undo");
	});
});
