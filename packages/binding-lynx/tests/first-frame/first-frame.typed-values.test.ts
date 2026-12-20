import { describe, expect, it } from "@rstest/core";
import fc from "fast-check";

import {
	markedName,
	typed,
	typedAttributes,
	unmarkedName,
	untyped,
} from "../../src/first-frame/typed-values.ts";

const TAG = "\uE000";

describe("Tagged values", () => {
	it("give back every JSON value they wrote, with its type (-0 as 0, as JSON writes it)", () => {
		fc.assert(
			fc.property(fc.jsonValue(), (value) => {
				const text = typed(value);
				if (value === null) {
					expect(text).toBeNull();
				} else {
					expect(JSON.stringify(untyped(text ?? ""))).toBe(JSON.stringify(value));
				}
			}),
		);
	});

	it("give back strings that start with the tag", () => {
		fc.assert(
			fc.property(fc.string(), (rest) => {
				expect(untyped(typed(`${TAG}${rest}`) ?? "")).toBe(`${TAG}${rest}`);
			}),
		);
	});

	it("write a string unchanged and leave null and undefined to Svelte, which leaves them out", () => {
		expect(typed("2")).toBe("2");
		expect(typed(null)).toBeNull();
		// oxlint-disable-next-line unicorn/no-useless-undefined -- the value under test
		expect(typed(undefined)).toBeUndefined();
	});

	it("write numbers, booleans and objects behind the tag", () => {
		expect(typed(2)).toBe(`${TAG}2`);
		expect(typed(false)).toBe(`${TAG}false`);
		expect(typed({ a: [1] })).toBe(`${TAG}{"a":[1]}`);
	});

	it("leave out a value JSON can't write, as the background does", () => {
		expect(typed(() => {})).toBeUndefined();
		expect(typed(1n)).toBeUndefined();
	});

	it("give back every attribute name, capitals included, from a name without capitals", () => {
		fc.assert(
			fc.property(fc.stringMatching(/^[A-Za-z_][\w:.-]*$/), (name) => {
				const marked = markedName(name);
				expect(marked).toBe(marked.toLowerCase());
				expect(unmarkedName(marked)).toBe(name);
			}),
		);
		expect(unmarkedName("title")).toBeNull();
	});

	it("flag a spread's handlers where the client listens: any `on` name with a value", () => {
		const written = typedAttributes({
			ontap: () => {},
			onimageTap: () => {},
			onscroll: null,
			Ontap: "x",
			action: () => {},
		});

		expect(written).toEqual({
			[markedName("ontap")]: TAG,
			[markedName("onimageTap")]: TAG,
			[markedName("onscroll")]: null,
			[markedName("action")]: undefined,
		});
	});
});
