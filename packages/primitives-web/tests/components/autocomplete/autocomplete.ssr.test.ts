// Autocomplete (ssr): server-renders only the inline input name for native FormData; server-renders
// only the outside-popup input name for native FormData; server-renders the default popup input
// value without a form name before hydration

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import AutocompleteFrame from "./fixtures/autocomplete-frame.svelte";

const inputTags = (html: string) => html.match(/<input\b[^>]*>/g) ?? [];

const attribute = (tag: string, name: string) =>
	tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? null;
/** The `<input>`s whose display value is `value`, by their `name`. */
const namedInputs = (html: string, value: string, name: string) =>
	inputTags(html).filter(
		(tag) => (attribute(tag, "value") ?? "") === value && attribute(tag, "name") === name,
	);

const byTestId = (html: string, testId: string) =>
	html.match(new RegExp(`<[a-z]+[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? null;

describe("<Autocomplete.Root /> server-side rendering", () => {
	it("server-renders only the inline input name for native FormData", () => {
		const { body } = render(AutocompleteFrame, {
			props: {
				sohedraForm: {},
				withSubmit: true,
				field: { name: "search" },
				tree: { items: ["alpha", "alpine"], rootProps: { inline: true }, bareList: true },
			},
		});

		expect(namedInputs(body, "", "search")).toHaveLength(1);
		expect(attribute(byTestId(body, "input") ?? "", "name")).toBe("search");
	});

	it("server-renders only the outside-popup input name for native FormData", () => {
		const { body } = render(AutocompleteFrame, {
			props: {
				sohedraForm: {},
				withSubmit: true,
				field: { name: "search" },
				tree: {
					items: ["alpha", "alpine"],
					withInputGroup: true,
					withTrigger: true,
				},
			},
		});

		expect(namedInputs(body, "", "search")).toHaveLength(1);
		expect(attribute(byTestId(body, "input") ?? "", "name")).toBe("search");
	});

	it("server-renders the default popup input value without a form name before hydration", () => {
		const { body } = render(AutocompleteFrame, {
			props: {
				sohedraForm: {},
				withSubmit: true,
				field: { name: "search" },
				tree: {
					items: ["alpha", "alpine"],
					rootProps: { defaultValue: "alpha" },
					withTrigger: true,
					withValue: true,
					inputInside: true,
					fieldInput: true,
				},
			},
		});

		expect(namedInputs(body, "alpha", "search")).toHaveLength(0);
		expect(byTestId(body, "input")).toBe(null);
	});
});
