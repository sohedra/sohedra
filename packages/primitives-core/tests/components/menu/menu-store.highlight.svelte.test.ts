// A filterable menu's highlight as the user moves it: typing, the arrow keys on the input, the
// pointer over items, items inserted, and an opening after a keyboard one; and what Enter, a
// custom match and the trigger's focus do.
import { describe, expect, it, vi } from "vitest";

import { createMenuFilterUser } from "../../kit/kit-menu-filter.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

const items = (...labels: string[]) => labels.map((label) => ({ label }));

describe("a filterable menu's highlight", () => {
	it.each([true, "always"] as const)(
		"keeps a highlight when typing does not change the trimmed query with autoHighlight=%s",
		(autoHighlight) => {
			const user = createMenuFilterUser(
				{ open: true },
				{ autoHighlight },
				items("Google Calendar", "Google Chrome"),
			);

			user.type("Google");
			expect(user.highlighted()).toBe("Google Calendar");

			user.type(" ");

			expect(user.filter.query.shown).toBe("Google ");
			expect(user.highlighted()).toBe("Google Calendar");
		},
	);

	it.each([true, "always"] as const)(
		"does not allow arrow navigation to escape when autoHighlight is %s",
		(autoHighlight) => {
			const user = createMenuFilterUser(
				{ open: true },
				{ autoHighlight },
				items("Rename", "Delete"),
			);
			if (autoHighlight === true) {
				user.type("e");
			} else {
				user.focusInput();
			}
			expect(user.highlighted()).toBe("Rename");

			user.key("ArrowUp");
			expect(user.highlighted()).toBe("Delete");

			user.key("ArrowDown");
			expect(user.highlighted()).toBe("Rename");
		},
	);

	it('preserves a pointer highlight when autoHighlight is "always"', () => {
		const user = createMenuFilterUser(
			{ open: true },
			{ autoHighlight: "always" },
			items("Rename", "Delete"),
		);

		user.hover("Delete");
		expect(user.highlighted()).toBe("Delete");

		user.leave();

		expect(user.highlighted()).toBe("Delete");
	});

	it("keeps the automatic highlight when typing moves it out from under the pointer", () => {
		const user = createMenuFilterUser(
			{ open: true },
			{ autoHighlight: true },
			items("Rename", "Delete"),
		);
		user.focusInput();
		user.type("e");
		user.hover("Delete");
		expect(user.highlighted()).toBe("Delete");

		// Only Delete matches, so it moves to the top of the list, away from the resting pointer.
		user.type("l");
		expect(user.visibleLabels()).toEqual(["Delete"]);
		user.leave();

		expect(user.highlighted()).toBe("Delete");
	});

	it("does not report the item that takes the highlighted index when an item is inserted", () => {
		const onItemHighlighted = vi.fn();
		const user = createMenuFilterUser(
			{ open: true, onItemHighlighted },
			{},
			items("Rename", "Delete", "Duplicate"),
		);
		user.focusInput();
		user.key("ArrowDown");
		user.key("ArrowDown");
		expect(onItemHighlighted).toHaveBeenLastCalledWith(
			user.itemElement("Delete"),
			expect.anything(),
		);
		onItemHighlighted.mockClear();

		user.items.unshift({ label: "Archive" });
		user.settle();

		expect(onItemHighlighted.mock.calls.map(([item]) => item)).toEqual([undefined]);
		expect(user.highlighted()).toBe(null);
	});

	it("does not seed a highlight when the trigger regains focus while open", () => {
		const user = createMenuFilterUser({}, {}, items("Rename"));
		user.pressOpen();
		user.focusInput();

		// Safari focuses the trigger on mousedown before the closing click lands.
		user.store.listNavigation.triggerFocus(event("focus"));
		user.settle();

		expect(user.store.activeIndex).toBe(null);
	});

	it("uses an updated custom filter function", () => {
		const startsWith = (item: string, query: string) => item.toLowerCase().startsWith(query);
		const endsWith = (item: string, query: string) => item.toLowerCase().endsWith(query);
		const user = createMenuFilterUser(
			{ open: true },
			{ filter: startsWith, defaultValue: "a" },
			items("Apple", "Banana"),
		);
		expect(user.visibleLabels()).toEqual(["Apple"]);

		user.providerProps.filter = endsWith;
		user.settle();

		expect(user.visibleLabels()).toEqual(["Banana"]);
	});

	it("does not activate a highlighted disabled item with Enter", () => {
		const user = createMenuFilterUser({ defaultOpen: true }, {}, [
			{ label: "Rename" },
			{ label: "Archive", disabled: true },
			{ label: "Delete" },
		]);
		user.focusInput();
		user.key("ArrowDown");
		user.key("ArrowDown");
		expect(user.highlighted()).toBe("Archive");

		expect(user.key("Enter")).toBe("activate");

		expect(user.store.popup.open).toBe(true);
	});

	it("does not highlight an item when a controlled open follows a keyboard open", () => {
		const user = createMenuFilterUser({}, {}, items("Rename", "Delete"));
		user.openByKey();
		expect(user.highlighted()).toBe("Rename");

		user.props.open = false;
		user.settle();
		user.store.popup.unmount();
		user.settle();
		user.props.open = true;
		user.settle();

		expect(user.highlighted()).toBe(null);
	});
});
