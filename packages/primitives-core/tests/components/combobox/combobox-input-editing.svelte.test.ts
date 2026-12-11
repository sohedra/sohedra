// ComboboxInputEditing's edits and focus: a typed edit opens the popup unless read-only, disabled,
// blank or autofilled; a composition closes an emptied input and drops the highlight; an inline
// list's highlight waits out the input's blur, unless a close, a hidden list or a shrink ends it.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createComboboxUser } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { event } from "../../kit/kit-stand-ins.js";

const fruits = ["apple", "banana", "cherry"];

describe("ComboboxInputEditing", () => {
	describe("edits and focus", () => {
		it("opens on typed text, not on autofill, blank text, or while read-only or disabled", () => {
			const typed = createComboboxUser({ items: fruits });
			typed.edit("a");
			expect(typed.store.open).toBe(true);

			const autofilled = createComboboxUser({ items: fruits });
			autofilled.edit("apple", false);
			autofilled.edit(" ");
			expect(autofilled.store.open).toBe(false);

			const readOnly = createComboboxUser({ items: fruits, readOnly: true });
			readOnly.edit("a");
			expect(readOnly.store.open).toBe(false);

			const disabled = createComboboxUser({ items: fruits });
			disabled.store.inputEditing.edit("a", { typed: true, disabled: true }, event("input"));
			disabled.settle();
			expect(disabled.store.open).toBe(false);
		});

		it("closes an outside input emptied during a composition without openOnInputClick", () => {
			const user = createComboboxUser({ items: fruits, openOnInputClick: false });
			user.compose("a");
			expect(user.store.open).toBe(true);
			user.store.inputEditing.compose("", { typed: true, disabled: false }, event("input"));
			user.settle();
			expect(user.store.open).toBe(false);
		});

		it("drops the highlight during a composition unless autoHighlight takes the composed text", () => {
			const user = createComboboxUser({ items: fruits });
			user.pressOpen();
			user.key("ArrowDown");
			expect(user.store.activeIndex).toBe(0);
			user.store.inputEditing.compose("b", { typed: true, disabled: false }, event("input"));
			user.settle();
			expect(user.store.activeIndex).toBe(null);

			const auto = createComboboxUser({ items: fruits, autoHighlight: true });
			auto.pressOpen();
			auto.key("ArrowDown");
			auto.store.inputEditing.compose("b", { typed: true, disabled: false }, event("input"));
			auto.settle();
			expect(auto.store.activeIndex).toBe(0);
			auto.store.inputEditing.compose("", { typed: true, disabled: false }, event("input"));
			auto.settle();
			expect(auto.store.activeIndex).toBe(null);
		});

		it("highlights nothing on refocus once the put-aside item left the inline list", () => {
			// A virtualized window: the items render at their own indices, with holes between.
			const windowAt = (start: number) => {
				const values: string[] = [];
				for (let index = start; index < start + 5; index += 1) {
					values[index] = `item-${index}`;
				}
				return values;
			};
			let window = windowAt(28);
			const user = createComboboxUser(
				{ inline: true, open: true, virtualized: true, defaultValue: "item-30" },
				{ rendered: () => window },
				{ unbound: ["open"] },
			);
			user.settle();
			expect(user.store.activeIndex).toBe(30);
			user.store.inputEditing.blurred();
			window = windowAt(40);
			user.settle();
			user.store.inputEditing.focused();
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});

		it("highlights nothing on refocus once the popup closed meanwhile", () => {
			const user = createComboboxUser(
				{ items: fruits, inline: true, open: true },
				{},
				{ unbound: ["open"] },
			);
			user.settle();
			user.key("ArrowDown");
			user.key("ArrowDown");
			expect(user.store.activeIndex).toBe(1);
			user.store.inputEditing.blurred();
			user.props.open = false;
			user.settle();
			user.props.open = true;
			user.settle();
			user.store.inputEditing.focused();
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});

		it("drops an inline list's highlight when typing opens it", () => {
			const user = createComboboxUser({ items: fruits, inline: true });
			user.settle();
			user.key("ArrowDown");
			expect(user.store.activeIndex).toBe(0);
			user.type("a");
			expect(user.store.open).toBe(true);
			expect(user.store.activeIndex).toBe(null);
		});

		it("puts nothing aside when a kept-mounted dialog's close blurs the input", () => {
			const user = createComboboxUser(
				{ items: fruits, inline: true },
				{},
				{ platformView: { inlineInDialog: () => true } },
			);
			user.store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
			user.settle();
			user.key("ArrowDown");
			expect(user.store.activeIndex).toBe(0);
			// The dialog keeps the list mounted: its close hides the highlight without unmounting.
			user.store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			expect(user.store.highlight.hidden).toBe(true);
			user.store.inputEditing.blurred();
			user.store.inputEditing.focused();
			flushSync();
			expect(user.store.activeIndex).toBe(null);
		});
	});
});
