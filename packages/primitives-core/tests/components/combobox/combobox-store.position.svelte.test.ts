// ComboboxStore's elements and anchoring: the parts' elements, where the input sits, and the
// reference the popup is anchored to (the input, or the trigger once a press or the popup holds it).
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element } from "../../kit/kit-stand-ins.js";

describe("ComboboxStore", () => {
	describe("elements and anchoring", () => {
		it("counts the input as inside the popup until an input says where it sits", () => {
			const { store } = createCombobox();
			expect(store.inputInsidePopup).toBe(true);
			store.elements.setInput(element("input"), false);
			flushSync();
			expect(store.inputInsidePopup).toBe(false);
		});

		it("anchors to an outside input, and to the trigger while the input is inside the popup", () => {
			const { store } = createCombobox();
			const input = element("input");
			const trigger = element("trigger");
			store.elements.setTrigger(trigger);
			store.elements.setInput(input, false);
			flushSync();
			expect(store.elements.reference).toBe(input);
			store.elements.setInput(input, true);
			flushSync();
			expect(store.elements.reference).toBe(trigger);
		});

		it("anchors to the trigger a press made the reference, until the open state changes", () => {
			const { store } = createCombobox({ items: ["a"] });
			const input = element("input");
			const trigger = element("trigger");
			store.elements.setTrigger(trigger);
			store.elements.setInput(input, false);
			store.elements.referTrigger();
			flushSync();
			expect(store.elements.reference).toBe(trigger);

			store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
			flushSync();
			expect(store.elements.reference).toBe(input);
		});

		it("makes a new input the reference again, whatever a trigger press made it", () => {
			const { store } = createCombobox();
			const trigger = element("trigger");
			const next = element("next input");
			store.elements.setTrigger(trigger);
			store.elements.setInput(element("input"), false);
			store.elements.referTrigger();
			store.elements.setInput(next, false);
			flushSync();
			expect(store.elements.reference).toBe(next);
		});

		it("holds each part's element until the part is gone", () => {
			const { store } = createCombobox();
			const elements = store.elements;
			const parts = {
				inputGroup: element("input group"),
				list: element("list"),
				chips: element("chips"),
				clear: element("clear"),
				empty: element("empty"),
				hiddenInput: element("hidden input"),
			};
			elements.setInputGroup(parts.inputGroup);
			elements.setList(parts.list);
			elements.setChips(parts.chips);
			elements.setClear(parts.clear);
			elements.setEmpty(parts.empty);
			elements.setHiddenInput(parts.hiddenInput);
			expect({
				inputGroup: elements.inputGroup,
				list: elements.list,
				chips: elements.chips,
				clear: elements.clear,
				empty: elements.empty,
				hiddenInput: elements.hiddenInput,
			}).toEqual(parts);

			elements.setList(null);
			elements.setClear(null);
			expect(elements.list).toBe(null);
			expect(elements.clear).toBe(null);
		});

		it("holds the modal popup's start and end dismiss buttons", () => {
			const { store } = createCombobox();
			const start = element("start");
			const end = element("end");
			store.elements.setDismissButton("start", start);
			store.elements.setDismissButton("end", end);
			expect(store.elements.dismissButtons).toEqual([start, end]);
			store.elements.setDismissButton("end", null);
			expect(store.elements.dismissButtons).toEqual([start, null]);
		});
	});
});
