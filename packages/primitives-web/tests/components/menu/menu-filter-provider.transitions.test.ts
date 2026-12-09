// Menu.FilterProvider while a popup closes with a query: the items the query rendered stay until the
// exit ends, then the query resets ("popup-close"), also on reopening first, an unmount action, the
// menu's removal, or a submenu's close.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import MenuFilterQueryExit from "./fixtures/menu-filter-query-exit.svelte";
import MenuFilterSubmenuQueryExit from "./fixtures/menu-filter-submenu-query-exit.svelte";

function itemNames() {
	return page
		.getByRole("menuitem")
		.elements()
		.map((item) => item.textContent);
}

async function openAndType(text: string) {
	await userEvent.click(page.getByRole("button", { name: "Fruit" }));
	const input = page.getByRole("searchbox", { name: "Filter fruit" });
	await expect.element(input).toHaveFocus();
	await userEvent.fill(input, text);
	await vi.waitFor(() => {
		expect(itemNames()).toEqual(["Apple", "Apricot", `Create "${text}"`]);
	});
	return input;
}

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	describe("closing with a query", () => {
		it("keeps an item rendered from the controlled query while the popup animates out", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await render(MenuFilterQueryExit, { onValueChange: vi.fn() });
			await openAndType("ap");

			await userEvent.keyboard("[Escape]");

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
			expect(itemNames()).toEqual(["Apple", "Apricot", 'Create "ap"']);
		});

		it("resets the query when the popup reopens before its exit transition completes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const onValueChange = vi.fn();
			await render(MenuFilterQueryExit, { onValueChange });
			const input = await openAndType("ap");
			onValueChange.mockClear();

			await userEvent.keyboard("[Escape]");

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
			expect(input.element()).toHaveValue("ap");

			await userEvent.click(page.getByRole("button", { name: "Fruit" }));

			await expect.element(page.getByRole("searchbox", { name: "Filter fruit" })).toHaveValue("");
			expect(page.getByTestId("popup").element()).toHaveAttribute("data-open");
			expect(itemNames()).toEqual(["Apple", "Apricot", "Banana"]);
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange).toHaveBeenCalledWith("", "popup-close");
		});

		it("keeps the query until a popup that prevented unmounting is unmounted", async () => {
			const onValueChange = vi.fn();
			const screen = await render(MenuFilterQueryExit, {
				onValueChange,
				rootProps: {
					onOpenChange(_, eventDetails) {
						eventDetails.preventUnmountOnClose();
					},
				},
			});
			const input = await openAndType("ap");

			await userEvent.keyboard("[Escape]");

			await expect
				.element(page.getByRole("button", { name: "Fruit" }))
				.toHaveAttribute("aria-expanded", "false");
			expect(input.element()).toHaveValue("ap");
			expect(itemNames()).toEqual(["Apple", "Apricot", 'Create "ap"']);
			expect(onValueChange).not.toHaveBeenCalledWith("", "popup-close");

			screen.component.unmount();

			await expect.element(page.getByTestId("popup")).not.toBeInTheDocument();
			expect(onValueChange).toHaveBeenLastCalledWith("", "popup-close");
		});

		it("resets the query when the menu is removed as its exit transition completes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const onValueChange = vi.fn();
			await render(MenuFilterQueryExit, { onValueChange, removeOnClose: true });
			await openAndType("ap");

			await userEvent.keyboard("[Escape]");

			const popup = page.getByTestId("popup");
			await expect.element(popup).toHaveAttribute("data-ending-style");
			expect(onValueChange).not.toHaveBeenCalledWith("", "popup-close");

			popup
				.element()
				.getAnimations()
				.forEach((animation) => animation.finish());

			await expect.element(page.getByRole("button", { name: "Fruit" })).not.toBeInTheDocument();
			expect(onValueChange).toHaveBeenLastCalledWith("", "popup-close");
		});

		it.each([
			{ name: "Escape", close: () => userEvent.keyboard("[Escape]") },
			{
				name: "an item press",
				close: () => userEvent.click(page.getByRole("menuitem", { name: "Apricot" })),
			},
			{ name: "an outside press", close: () => userEvent.click(document.body) },
		])(
			"keeps externally filtered items while the popup animates out after $name",
			async ({ close }) => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				const onValueChange = vi.fn();
				await render(MenuFilterQueryExit, { onValueChange, external: true });

				await userEvent.click(page.getByRole("button", { name: "Fruit" }));
				const input = page.getByRole("searchbox", { name: "Filter fruit" });
				await userEvent.type(input, "ap");
				await vi.waitFor(() => {
					expect(itemNames()).toEqual(["Apple", "Apricot"]);
				});

				await close();

				const popup = page.getByTestId("popup");
				await expect.element(popup).toHaveAttribute("data-ending-style");
				expect(itemNames()).toEqual(["Apple", "Apricot"]);
				expect(input.element()).toHaveValue("ap");
				expect(onValueChange).not.toHaveBeenCalledWith("", "popup-close");

				popup
					.element()
					.getAnimations()
					.forEach((animation) => animation.finish());
				await expect.element(popup).not.toBeInTheDocument();
				await vi.waitFor(() => {
					expect(onValueChange).toHaveBeenLastCalledWith("", "popup-close");
				});
			},
		);
	});
});

describe("<Menu.FilterProvider><Menu.SubmenuRoot/></Menu.FilterProvider>", () => {
	function folderNames() {
		return page
			.getByTestId("submenu-list")
			.getByRole("menuitem")
			.elements()
			.map((item) => item.textContent);
	}

	describe("prop: value", () => {
		it("resets the controlled query when an item press closes the whole menu", async () => {
			const onValueChange = vi.fn();
			await render(MenuFilterSubmenuQueryExit, { onValueChange });

			const input = page.getByRole("searchbox", { name: "Filter folders" });
			await userEvent.type(input, "p");
			await expect.element(page.getByRole("menuitem", { name: "Archive" })).not.toBeInTheDocument();
			expect(onValueChange.mock.calls).toEqual([["p", "input-change"]]);

			await userEvent.click(page.getByRole("menuitem", { name: "Projects" }));

			await expect.element(page.getByTestId("parent-popup")).not.toBeInTheDocument();
			expect(onValueChange.mock.calls).toEqual([
				["p", "input-change"],
				["", "popup-close"],
			]);
		});
	});

	describe("prop: filter", () => {
		it("keeps externally filtered items while the submenu animates out", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const onValueChange = vi.fn();
			await render(MenuFilterSubmenuQueryExit, {
				onValueChange,
				external: true,
			});

			const input = page.getByRole("searchbox", { name: "Filter folders" });
			await userEvent.click(input);
			await userEvent.type(input, "p");
			await vi.waitFor(() => {
				expect(folderNames()).toEqual(["Projects", "Photos"]);
			});

			await userEvent.keyboard("[Escape]");

			const popup = page.getByTestId("submenu-popup");
			await expect.element(popup).toHaveAttribute("data-ending-style");
			expect(folderNames()).toEqual(["Projects", "Photos"]);
			expect(input.element()).toHaveValue("p");
			expect(onValueChange).not.toHaveBeenCalledWith("", "popup-close");

			popup
				.element()
				.getAnimations()
				.forEach((animation) => animation.finish());
			await expect.element(popup).not.toBeInTheDocument();
			await vi.waitFor(() => {
				expect(onValueChange).toHaveBeenLastCalledWith("", "popup-close");
			});
		});
	});
});
