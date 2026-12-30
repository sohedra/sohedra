import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	edit,
	leave,
	paste,
	shown,
	tap,
	type,
	value,
	type NumberPageProps,
} from "../../kit/kit-number-field.js";
import NumberFieldWithIntl from "./fixtures/number-field-with-intl.svelte";

const draw = (props: NumberPageProps, platform: "Android" | "iOS" = "Android") =>
	render(NumberFieldWithIntl, { props, systemInfo: { platform } });

describe("A number field in an app with its own formatter", () => {
	it.each([
		{
			what: "German",
			props: { locale: "de-DE" },
			typed: "1.234,5",
			number: 1234.5,
			text: "1.234,5",
		},
		{
			what: "French",
			props: { locale: "fr-FR" },
			typed: "1234,5",
			number: 1234.5,
			text: "1 234,5",
		},
		{ what: "Persian", props: { locale: "fa-IR" }, typed: "۱۲٫۵", number: 12.5, text: "۱۲٫۵" },
		{
			what: "Brazilian money",
			props: { locale: "pt-BR", format: { style: "currency", currency: "BRL" } } as const,
			typed: "-R$ 5,5",
			number: -5.5,
			text: "-R$ 5,50",
		},
		{
			what: "a speed",
			props: { locale: "en", format: { style: "unit", unit: "kilometer-per-hour" } } as const,
			typed: "80 km/h",
			number: 80,
			text: "80 km/h",
		},
	])("reads and shows $what", async ({ props, typed, number, text }) => {
		await draw(props);
		await type(typed);
		expect(value()).toBe(String(number));
		await leave();
		expect(shown().replace(/\s/g, " ")).toBe(text);
	});

	it("goes on from its own text, and steps", async () => {
		await draw({ locale: "fr-FR", value: 1234567.5 });
		await tap("more");
		expect(shown().replace(/\s/g, " ")).toBe("1 234 568,5");
		await edit(`${shown()}2`);
		expect(value()).toBe("1234568.52");
	});

	it("takes the point of its language and not that of another", async () => {
		await draw({ locale: "de-DE", value: 1 });
		await paste("1.234");
		expect(value()).toBe("1234");
	});

	it("follows a new locale", async () => {
		const { rerender } = await draw({ locale: "en-US", value: 1234.5 });
		expect(shown()).toBe("1,234.5");
		await rerender({ locale: "de-DE" });
		expect(shown()).toBe("1.234,5");
	});

	it.each([
		{ props: { locale: "de-DE", min: 0 }, keyboard: "text" },
		{ props: { locale: "en-US", min: 0 }, keyboard: "digit" },
		{
			props: { min: 0, format: { style: "currency", currency: "JPY" } } as const,
			keyboard: "number",
		},
	])("asks Android for the keyboard with its point: $keyboard", async ({ props, keyboard }) => {
		await draw(props);
		expect(byId("input").attribute("type")).toBe(keyboard);
	});

	it("asks an iPhone for its number pad only where that types the digits of the language", async () => {
		const whole = { min: 0, max: 30, format: { maximumFractionDigits: 0 } };
		const { rerender } = await draw({ ...whole, locale: "de-DE" }, "iOS");
		expect(byId("input").attribute("type")).toBe("number");
		await rerender({ locale: "fa-IR" });
		expect(byId("input").attribute("type")).toBe("text");
	});
});
