// The text filter over a collator: an item's text holds the query anywhere, at its start or at its
// end, by the collator's comparison; an empty query matches everything; an item reads as its label.

import { describe, expect, it } from "vitest";

import { createTextFilter } from "../../../src/foundation/filter/index.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

/** The default filter's comparison: case, accents and punctuation don't count. */
const filter = createTextFilter(
	intlLocale.collator("en-US", { usage: "search", sensitivity: "base", ignorePunctuation: true }),
);

describe("createTextFilter", () => {
	it("matches a query anywhere in the text, ignoring case and accents", () => {
		expect(filter.contains("Résumé", "resume")).toBe(true);
		expect(filter.contains("Germany", "MAN")).toBe(true);
		expect(filter.contains("France", "spain")).toBe(false);
	});

	it("matches the query at the start or at the end of the text", () => {
		expect(filter.startsWith("Germany", "ger")).toBe(true);
		expect(filter.startsWith("Germany", "man")).toBe(false);
		expect(filter.endsWith("Germany", "ANY")).toBe(true);
		expect(filter.endsWith("Germany", "ger")).toBe(false);
	});

	it("doesn't match a text shorter than the query", () => {
		expect(filter.contains("Ge", "Germany")).toBe(false);
		expect(filter.endsWith("ny", "Germany")).toBe(false);
	});

	it("matches every item with an empty query", () => {
		expect(filter.contains("France", "")).toBe(true);
		expect(filter.startsWith("France", "")).toBe(true);
		expect(filter.endsWith("France", "")).toBe(true);
	});

	it("reads an item through itemToString, else an object's label", () => {
		expect(filter.contains({ value: "jp", label: "Japan" }, "jap")).toBe(true);
		expect(filter.contains({ code: "JP", name: "Japan" }, "jp", (item) => item.code)).toBe(true);
		expect(filter.startsWith({ value: "de", label: "Germany" }, "de")).toBe(false);
	});
});
