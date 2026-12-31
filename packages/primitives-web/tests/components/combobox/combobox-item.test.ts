// Combobox.Item: selects item and closes in single mode; calls onClick when clicked with a pointer;
// calls onClick when selected with Enter key (via root interaction); does not select the item when
// onClick prevents upstream handler; does not select disabled item; inherits the disabled state…

import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { dispatch, touchPress } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFilteredWindow from "./fixtures/combobox-filtered-window.svelte";
import ComboboxLinkItem from "./fixtures/combobox-link-item.svelte";
import ComboboxLoggingItems from "./fixtures/combobox-logging-items.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const ONE_TWO = [
	{ value: "one", text: "one" },
	{ value: "two", text: "two" },
];

describe("Combobox.Item", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("selects item and closes in single mode", async () => {
		await render(ComboboxTree, { rendered: ONE_TWO, rootProps: { defaultOpen: true } });

		const input = page.getByTestId("input").element();
		dispatch(page.getByRole("option", { name: "two" }).element(), "click");
		await settle();

		expect(input).toHaveValue("two");
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	describe("prop: onClick", () => {
		it("calls onClick when clicked with a pointer", async () => {
			const handleClick = vi.fn();
			await render(ComboboxTree, {
				items: ["apple", "banana"],
				keyed: true,
				rootProps: { openOnInputClick: true },
				itemProps: { onclick: handleClick },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			const option = page.getByRole("option", { name: "banana" }).element();
			await userEvent.click(option);

			expect(handleClick.mock.calls.length).toBe(1);
		});

		it("calls onClick when selected with Enter key (via root interaction)", async () => {
			const handleClick = vi.fn();
			await render(ComboboxTree, {
				items: ["one", "two"],
				keyed: true,
				rootProps: { openOnInputClick: true },
				itemProps: { onclick: handleClick },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(handleClick.mock.calls.length).toBe(1);
		});

		it("does not select the item when onClick prevents upstream handler", async () => {
			const handleClick = vi.fn((event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler());
			await render(ComboboxTree, {
				rendered: [{ value: "one", text: "one", props: { onclick: handleClick } }, ONE_TWO[1]!],
				rootProps: { defaultOpen: true },
			});

			const option = page.getByRole("option", { name: "one" }).element();
			await userEvent.click(option);
			await settle();

			const input = page.getByTestId("input").element();
			expect(handleClick.mock.calls.length).toBe(1);
			expect(input).toHaveValue("");
			expect(page.getByRole("listbox").query()).not.toBe(null);
		});
	});

	it("does not select disabled item", async () => {
		await render(ComboboxTree, {
			rendered: [ONE_TWO[0]!, { value: "two", text: "two", props: { disabled: true } }],
			rootProps: { defaultOpen: true },
		});

		const input = page.getByTestId("input").element();
		dispatch(page.getByRole("option", { name: "two" }).element(), "click");
		await settle();

		expect(input).toHaveValue("");
	});

	it("inherits the disabled state from the root", async () => {
		const handleClick = vi.fn();

		await render(ComboboxTree, {
			rendered: [{ value: "one", text: "one", props: { onclick: handleClick } }],
			rootProps: { defaultOpen: true, disabled: true },
		});

		const item = page.getByRole("option", { name: "one" }).element();
		expect(item).toHaveAttribute("data-disabled");

		await userEvent.click(item, { force: true });
		await settle();

		expect(handleClick).not.toHaveBeenCalled();
		expect(page.getByTestId("input").element()).toHaveValue("");
	});

	it("Enter selects highlighted item", async () => {
		await render(ComboboxTree, { rendered: ONE_TWO });

		const input = page.getByTestId("input").element();
		await userEvent.click(input);
		await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
		await userEvent.keyboard("{ArrowDown}");
		await userEvent.keyboard("{Enter}");

		await vi.waitFor(() => expect(input).toHaveValue("one"));
		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("keeps the input focused after selecting an item with touch", async () => {
		await render(ComboboxTree, {
			rendered: ONE_TWO,
			rootProps: { defaultOpen: true },
		});

		const input = page.getByTestId("input").element();
		await userEvent.click(input);
		expect(input).toHaveFocus();

		const option = page.getByRole("option", { name: "two" }).element();

		// A finger's tap as the original's user-event makes it; no real input taps in the tests.
		touchPress(option);
		dispatch(option, "pointerup", { pointerType: "touch" });
		dispatch(option, "mouseup");
		dispatch(option, "click", { detail: 1 });

		await vi.waitFor(() => expect(input).toHaveValue("two"));
		expect(input).toHaveFocus();
	});

	it("prevents default on mousedown so pointer selection does not steal input focus", async () => {
		await render(ComboboxTree, { rendered: ONE_TWO, rootProps: { defaultOpen: true } });

		const option = page.getByRole("option", { name: "two" }).element();
		const mouseDown = new MouseEvent("mousedown", {
			bubbles: true,
			cancelable: true,
			button: 0,
		});

		option.dispatchEvent(mouseDown);

		expect(mouseDown.defaultPrevented).toBe(true);
	});

	it("multiple mode toggles selection and stays open", async () => {
		await render(ComboboxTree, {
			rendered: [
				{ value: "a", text: "a" },
				{ value: "b", text: "b" },
			],
			rootProps: { multiple: true },
		});

		const input = page.getByTestId("input").element();
		await userEvent.click(input);
		await vi.waitFor(() => {
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});

		const a = page.getByRole("option", { name: "a" }).element();
		await userEvent.click(a);
		expect(a).toHaveAttribute("aria-selected", "true");
		expect(page.getByRole("listbox").element()).not.toBe(null);

		await userEvent.click(a);
		expect(a).not.toHaveAttribute("aria-selected", "true");
	});

	it("reflects selected value with aria-selected when reopening", async () => {
		await render(ComboboxTree, {
			rendered: ONE_TWO,
			rootProps: { defaultValue: "two" },
		});

		const input = page.getByTestId("input").element();
		await userEvent.click(input);
		await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
		await vi.waitFor(() =>
			expect(page.getByRole("option", { name: "two" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			),
		);
	});

	describe("link handling", () => {
		// The test page must not navigate: the click is prevented once the combobox has handled it.
		beforeEach(() => {
			const preventNavigation = (event: MouseEvent) => event.preventDefault();
			window.addEventListener("click", preventNavigation);
			return () => window.removeEventListener("click", preventNavigation);
		});

		it("clicking a link inside an item does not select or close (anchor with href)", async () => {
			await render(ComboboxLinkItem, { href: "/somewhere", testId: "link-one" });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			const link = page.getByTestId("link-one").element();

			await userEvent.click(link);

			await vi.waitFor(() => expect(input.value).toBe(""));
			expect(page.getByRole("listbox").query()).not.toBe(null);
		});

		it("clicking a hash link inside an item does not select and closes popup (anchor with #hash)", async () => {
			await render(ComboboxLinkItem, { href: "#section", testId: "link-hash" });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			const link = page.getByTestId("link-hash").element();

			await userEvent.click(link);

			await vi.waitFor(() => expect(input.value).toBe(""));
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("clicking an anchor without href behaves like normal item (selects and closes)", async () => {
			await render(ComboboxLinkItem, { testId: "anchor-no-href" });

			const input = page.getByRole("combobox").element() as HTMLInputElement;

			await userEvent.click(page.getByTestId("anchor-no-href").element());

			await vi.waitFor(() => expect(input.value).toBe("one"));
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});

	// Virtualized items without an explicit `index` resolve their index from the filtered set.
	// Filtering must keep that index fresh, otherwise keyboard highlight/Enter selection targets the
	// wrong filtered item.
	describe("virtualized without explicit index", () => {
		const virtualized = {
			items: ["one", "two", "three", "four", "five"],
			keyed: true,
			rootProps: { virtualized: true },
		};

		it("selects the highlighted filtered item with the keyboard after filtering", async () => {
			await render(ComboboxTree, virtualized);

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Narrows the list to items containing "f" ("four", "five"), which sat at full-list
			// indices 3 and 4. The first filtered item is now "four", not "one".
			await userEvent.type(input, "f");
			await vi.waitFor(() => expect(page.getByRole("option", { name: "one" }).query()).toBe(null));
			expect(page.getByRole("option", { name: "four" }).element()).not.toBe(null);

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => expect(input).toHaveValue("four"));
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("selects the clicked filtered item after filtering", async () => {
			await render(ComboboxTree, virtualized);

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.type(input, "f");
			await vi.waitFor(() => expect(page.getByRole("option", { name: "one" }).query()).toBe(null));

			await userEvent.click(page.getByRole("option", { name: "five" }).element());

			await vi.waitFor(() => expect(input).toHaveValue("five"));
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("registers a rendered window at its filtered indexes", async () => {
			let store: ComboboxStore<WebTypes> | undefined;
			await render(ComboboxFilteredWindow, {
				items: ["one", "two", "three", "four", "five"],
				onStore: (value) => (store = value),
			});

			await userEvent.click(page.getByTestId("input").element());
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			const { collection, values } = store!;
			const snapshot = Array.from(
				{ length: values.length },
				(_, index) => collection.elementAt(index)?.textContent ?? "",
			).join("|");

			expect(snapshot).toBe("||three|four|");
		});

		it("does not register an item missing from the filtered values", async () => {
			await render(ComboboxTree, {
				items: ["one"],
				rendered: [{ value: undefined, text: "missing value" }],
				rootProps: { virtualized: true, defaultOpen: true },
			});

			const input = page.getByTestId("input").element();
			const item = page.getByRole("option", { name: "missing value" }).element();

			await userEvent.hover(item);

			dispatch(item, "mousemove", { movementX: 1, movementY: 1 });

			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(item).not.toHaveAttribute("data-highlighted");
			expect(item).not.toHaveAttribute("id");
		});
	});

	describe("virtualized with explicit index", () => {
		it("selects the highlighted filtered item with the keyboard after filtering", async () => {
			await render(ComboboxTree, {
				items: ["one", "two", "three"],
				keyed: true,
				indexed: true,
				rootProps: { virtualized: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			await userEvent.type(input, "t");
			await vi.waitFor(() => expect(page.getByRole("option", { name: "one" }).query()).toBe(null));

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => expect(input).toHaveValue("two"));
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});

	// A keystroke that doesn't change which items match must not re-render the items that stay
	// mounted.
	describe("item re-renders on keystroke", () => {
		it("does not re-render still-mounted items when filtering keeps the same membership", async () => {
			const renderSpy = vi.fn();

			await render(ComboboxLoggingItems, {
				items: ["apple", "apricot", "avocado"],
				onRender: renderSpy,
			});

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(page.getByRole("option").elements()).toHaveLength(3);

			renderSpy.mockClear();

			// "a" matches all three items, so the filtered set is unchanged and every item stays mounted.
			enterValue(page.getByTestId("input").element(), "a");

			await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveValue("a"));
			expect(page.getByRole("option").elements()).toHaveLength(3);

			expect(renderSpy).not.toHaveBeenCalled();
		});
	});

	describe("prop: index", () => {
		// Explicitly indexed items in a non-virtualized list must register, so hover can resolve the
		// item and move `data-highlighted` off the previous item.
		it("updates the highlight on hover in a non-virtualized list", async () => {
			const items = ["apple", "banana", "cherry"];
			await render(ComboboxTree, {
				items,
				rendered: items.map((item, index) => ({
					value: item,
					text: item,
					key: item,
					props: { index },
				})),
				rootProps: { defaultOpen: true, autoHighlight: true },
			});

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const banana = page.getByRole("option", { name: "banana" }).element();
			await userEvent.hover(banana);
			dispatch(banana, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => {
				expect(banana).toHaveAttribute("data-highlighted");
			});

			const cherry = page.getByRole("option", { name: "cherry" }).element();
			await userEvent.hover(cherry);
			dispatch(cherry, "mousemove", { movementX: 1, movementY: 1 });
			await vi.waitFor(() => {
				expect(cherry).toHaveAttribute("data-highlighted");
			});
			expect(banana).not.toHaveAttribute("data-highlighted");
		});

		it("does not assign an id to an explicitly unregistered item", async () => {
			await render(ComboboxTree, {
				withInput: false,
				bareList: true,
				rendered: [{ value: "orphan", text: "orphan", props: { index: -1 } }],
				rootProps: { defaultOpen: true },
			});

			expect(page.getByRole("option", { name: "orphan" }).element()).not.toHaveAttribute("id");
		});
	});
});

describe("Combobox part utilities", () => {
	it("does nothing when the highlighted item is not rendered", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxTree, {
			items: ["apple"],
			rootProps: { defaultOpen: true, onValueChange },
		});
		const input = page.getByRole("combobox").element();
		await userEvent.click(input);
		await userEvent.keyboard("{ArrowDown}");
		await expect
			.element(page.getByRole("option", { name: "apple" }))
			.toHaveAttribute("data-highlighted");

		// The highlighted item leaves the list before Enter.
		await userEvent.fill(input, "zzz");
		expect(page.getByRole("option", { name: "apple" }).query()).toBe(null);
		await userEvent.keyboard("{Enter}");

		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("clicks the rendered highlighted item with the originating event", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxTree, {
			items: ["apple", "banana"],
			rootProps: { defaultOpen: true, onValueChange },
		});
		const click = vi.fn();
		page.getByRole("option", { name: "apple" }).element().addEventListener("click", click);
		const input = page.getByRole("combobox").element();
		let enter: Event | null = null;
		input.addEventListener("keydown", (event) => {
			if ((event as KeyboardEvent).key === "Enter") {
				enter = event;
			}
		});
		await userEvent.click(input);
		await userEvent.keyboard("{ArrowDown}");
		await userEvent.keyboard("{Enter}");

		expect(click).toHaveBeenCalledOnce();
		expect(onValueChange.mock.calls[0]![1].event).toBe(enter);
		expect(page.getByRole("listbox").query()).toBe(null);
	});
});
