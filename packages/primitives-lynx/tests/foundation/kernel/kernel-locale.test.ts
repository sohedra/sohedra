// setLocale: the page's numbers in an app's own formatter and language, which a component's locale
// wins over, and what is shown following a later call.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it } from "vitest";

import { lynxPlatform, setLocale } from "../../../src/foundation/kernel/index.js";
import KernelLocale from "./fixtures/kernel-locale.svelte";

const numberFormat = (locales?: string | string[], options?: Intl.NumberFormatOptions) =>
	new Intl.NumberFormat(locales, options);
const format = (locale?: string) => lynxPlatform.locale.numberFormat(locale).format(1234.5);

describe("setLocale", () => {
	afterEach(() => setLocale({}));

	it("formats in English until an app sets a formatter", () => {
		expect(format()).toBe("1,234.5");
	});

	it("uses the app's formatter and language, unless a component names its own", () => {
		setLocale({ locale: "de", numberFormat });
		expect(format()).toBe("1.234,5");
		expect(format("en")).toBe("1,234.5");
	});

	it("changes what is shown", async () => {
		await render(KernelLocale);
		expect(screen.getByTestId("number")).toHaveTextContent("1,234.5");
		setLocale({ locale: "de", numberFormat });
		await expect.poll(() => screen.getByTestId("number").text).toBe("1.234,5");
	});
});
