// Combobox (filter): uses default options when called without arguments; matches the start and end
// of an item label; filters selected and unselected items in single and multiple modes

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ComboboxUseFilterProbe from "./fixtures/combobox-use-filter-probe.svelte";

describe("useComboboxFilter", () => {
	it("uses default options when called without arguments", async () => {
		await render(ComboboxUseFilterProbe, {
			checks: { contains: (filter) => filter.contains("Apple", "app") },
		});

		expect(page.getByText("true", { exact: true }).element()).not.toBe(null);
	});

	it("matches the start and end of an item label", async () => {
		await render(ComboboxUseFilterProbe, {
			options: { locale: "en" },
			checks: {
				"starts-match": (filter) => filter.startsWith("Éclair", "ec"),
				"starts-inner": (filter) => filter.startsWith("Éclair", "clair"),
				"starts-empty": (filter) => filter.startsWith("Éclair", ""),
				"starts-longer": (filter) => filter.startsWith("Tea", "teapot"),
				"ends-match": (filter) => filter.endsWith("Crème brûlée", "BRULEE"),
				"ends-inner": (filter) => filter.endsWith("Crème brûlée", "crème"),
				"ends-empty": (filter) => filter.endsWith("Crème brûlée", ""),
				"ends-longer": (filter) => filter.endsWith("Tea", "iced tea"),
				"object-item": (filter) =>
					filter.startsWith({ label: "Banana" }, "ban", (item) => item.label),
			},
		});

		expect(page.getByTestId("starts-match").element()).toHaveTextContent("true");
		expect(page.getByTestId("starts-inner").element()).toHaveTextContent("false");
		expect(page.getByTestId("starts-empty").element()).toHaveTextContent("true");
		expect(page.getByTestId("starts-longer").element()).toHaveTextContent("false");
		expect(page.getByTestId("ends-match").element()).toHaveTextContent("true");
		expect(page.getByTestId("ends-inner").element()).toHaveTextContent("false");
		expect(page.getByTestId("ends-empty").element()).toHaveTextContent("true");
		expect(page.getByTestId("ends-longer").element()).toHaveTextContent("false");
		expect(page.getByTestId("object-item").element()).toHaveTextContent("true");
	});

	it("filters selected and unselected items in single and multiple modes", async () => {
		const checks = {
			"selected-match": (filter: { contains: (item: string, query: string) => boolean }) =>
				filter.contains("Banana", "apple"),
			"item-match": (filter: { contains: (item: string, query: string) => boolean }) =>
				filter.contains("Banana", "nan"),
		};
		const view = await render(ComboboxUseFilterProbe, {
			options: { locale: "en", multiple: false, value: "Apple" },
			checks,
		});

		expect(page.getByTestId("selected-match").element()).toHaveTextContent("true");
		expect(page.getByTestId("item-match").element()).toHaveTextContent("true");

		await view.rerender({ options: { locale: "en", multiple: true, value: "Apple" } });

		expect(page.getByTestId("selected-match").element()).toHaveTextContent("false");
		expect(page.getByTestId("item-match").element()).toHaveTextContent("true");
	});
});
