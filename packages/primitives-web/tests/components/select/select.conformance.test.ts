// The shared suites Select runs: the part contract of each part with behaviour of its own, the
// field-control suite for Select.Trigger, and the popup, list, positioner and filterable-popup suites.

import type { Component } from "svelte";
import { expect } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";
import type {
	SelectClearState,
	SelectEmptyState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectItemIndicatorState,
	SelectItemState,
	SelectItemTextState,
	SelectInputState,
	SelectPopupState,
	SelectPositionerState,
	SelectTriggerState,
	SelectValueState,
} from "#lib/components/select/select-types.js";

import { describeFieldControl } from "../../conformance/conformance-field-control.js";
import { describeFilterablePopupConformance } from "../../conformance/conformance-filterable-popup.js";
import { describeListConformance } from "../../conformance/conformance-list.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import { describePositionerConformance } from "../../conformance/conformance-positioner.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { hiddenInput } from "../../kit/kit-form.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectFilterInputWrapper from "./fixtures/select-filter-input-wrapper.svelte";
import SelectFilterPartWrapper from "./fixtures/select-filter-part-wrapper.svelte";
import SelectFilterable from "./fixtures/select-filterable.svelte";
import SelectGroupLabelWrapper from "./fixtures/select-group-label-wrapper.svelte";
import SelectInField from "./fixtures/select-in-field.svelte";
import SelectInForm from "./fixtures/select-in-form.svelte";
import SelectItemTextWrapper from "./fixtures/select-item-text-wrapper.svelte";
import SelectPopupWrapper from "./fixtures/select-popup-wrapper.svelte";
import SelectPositionerWrapper from "./fixtures/select-positioner-wrapper.svelte";
import SelectRootWrapper from "./fixtures/select-root-wrapper.svelte";

/** The select entry, where the server finds each part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/** An item rendered outside a listbox, as the wrappers leave it: a page puts it in the popup. */
const OPTION_ALONE = {
	"aria-required-parent":
		"the wrapper renders the item without the listbox it belongs in; select.a11y.test.ts renders an open select",
};

/** Chooses the item named `name` from the select whose trigger is `trigger`, as a user does. */
async function choose(trigger: Locator, name: string): Promise<void> {
	await userEvent.click(trigger);
	await userEvent.click(page.getByRole("option", { name }));
	await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
	await expect.element(trigger).toHaveFocus();
}

/** Select.Trigger in a Field: a user fills it by choosing "Apple" and clears it with "None". */
const fieldControlSetup = {
	role: "combobox" as const,
	inField: SelectInField,
	inForm: SelectInForm,
	fill: (control: Locator) => choose(control, "Apple"),
	clear: (control: Locator) => choose(control, "None"),
	setNative: (container: HTMLElement, events: readonly ("input" | "change")[]) => {
		const input = hiddenInput(container, "text");
		input.value = "apple";
		for (const type of events) {
			input.dispatchEvent(new Event(type, { bubbles: true }));
		}
	},
	nativeFilled: (container: HTMLElement) => hiddenInput(container, "text").value !== "",
};

describeFieldControl("Select.Trigger", () => fieldControlSetup);

/**
 * Select.Trigger as the conformance suite sees it: in a Root whose `open` the state props set. It
 * renders a native button, so its render snippet's `<button>` needs nothing more.
 */
const triggerSetup: ConformanceSetup<SelectTriggerState> = {
	part: Select.Trigger as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "button",
	server: {
		part: { url: SELECT, name: "Select.Trigger" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-popup-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	axe: {
		props: { "aria-label": "Select" },
		disable: {
			"aria-required-attr":
				"the wrapper opens the trigger without a popup, so its `aria-controls` names nothing; select.a11y.test.ts checks an open select",
		},
	},
};

describeConformance("Select.Trigger", () => triggerSetup);

/**
 * Select.Value as the conformance suite sees it: in an open Root, showing its placeholder, which
 * gives it a size to click. Its `children` formats the value rather than reading the state, so the
 * suite skips its children checks; select-value.test.ts tests it.
 */
const valueSetup: ConformanceSetup<SelectValueState> = {
	part: Select.Value as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	props: { placeholder: "Placeholder" },
	defaultTag: "span",
	server: {
		part: { url: SELECT, name: "Select.Value" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	childless: true,
};

describeConformance("Select.Value", () => valueSetup);

/**
 * Select.Positioner as the conformance suite sees it: in an open Root > Portal. The Portal renders
 * after mount only, so the server leaves the positioner out.
 */
const positionerSetup: ConformanceSetup<SelectPositionerState> = {
	part: Select.Positioner as Component<Record<string, unknown>>,
	wrapper: SelectPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Positioner" },
		wrapper: {
			url: new URL("./fixtures/select-positioner-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Select.Positioner", () => positionerSetup);

/**
 * Select.Popup as the conformance suite sees it: in an open Root > Portal > Positioner. The Portal
 * renders after mount only, so the server leaves the popup out.
 */
const popupSetup: ConformanceSetup<SelectPopupState> = {
	part: Select.Popup as Component<Record<string, unknown>>,
	wrapper: SelectPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Popup" },
		wrapper: {
			url: new URL("./fixtures/select-popup-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
	axe: {
		props: { "aria-label": "Options" },
		disable: {
			"aria-required-children":
				"the wrapper renders the popup, a listbox with no Select.List, without items; select.a11y.test.ts renders it with options",
		},
	},
};

describeConformance("Select.Popup", () => popupSetup);

/**
 * Select.Item as the conformance suite sees it: in an open Root. Through the render snippet's
 * `<button>` it is a native button.
 */
const itemSetup: ConformanceSetup<SelectItemState> = {
	part: Select.Item as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	props: { value: "" },
	renderProps: { nativeButton: true },
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Item" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	axe: { disable: OPTION_ALONE },
};

describeConformance("Select.Item", () => itemSetup);

/** Select.ItemText as the conformance suite sees it: in an Item of an open Root. */
const itemTextSetup: ConformanceSetup<SelectItemTextState> = {
	part: Select.ItemText as Component<Record<string, unknown>>,
	wrapper: SelectItemTextWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.ItemText" },
		wrapper: {
			url: new URL("./fixtures/select-item-text-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	axe: { disable: OPTION_ALONE },
};

describeConformance("Select.ItemText", () => itemTextSetup);

/** Select.ItemIndicator as the conformance suite sees it: in an Item of an open Root. */
const itemIndicatorSetup: ConformanceSetup<SelectItemIndicatorState> = {
	part: Select.ItemIndicator as Component<Record<string, unknown>>,
	wrapper: SelectItemTextWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "span",
	server: {
		part: { url: SELECT, name: "Select.ItemIndicator" },
		wrapper: {
			url: new URL("./fixtures/select-item-text-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	axe: {
		disable: {
			...OPTION_ALONE,
			"aria-toggle-field-name":
				"the wrapper renders the item with only its hidden indicator, so it has no text; select.a11y.test.ts renders items with text",
		},
	},
};

describeConformance("Select.ItemIndicator", () => itemIndicatorSetup);

/** Select.Group as the conformance suite sees it: in an open Root. */
const groupSetup: ConformanceSetup<SelectGroupState> = {
	part: Select.Group as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Group" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.Group", () => groupSetup);

/** Select.GroupLabel as the conformance suite sees it: in a Group of an open Root. */
const groupLabelSetup: ConformanceSetup<SelectGroupLabelState> = {
	part: Select.GroupLabel as Component<Record<string, unknown>>,
	wrapper: SelectGroupLabelWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.GroupLabel" },
		wrapper: {
			url: new URL("./fixtures/select-group-label-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.GroupLabel", () => groupLabelSetup);

describePopupConformance("Select", () => ({
	demo: SelectDemo,
	// `open` goes to the demo's own `open` (bound to the Root), which a spread can't override. The
	// trigger is labelled, as a page labels it: a combobox isn't named by its value.
	props: ({ root: { open, ...rootProps } = {}, trigger, portal, popup }) => ({
		open,
		rootProps,
		triggerProps: { "aria-label": "Select", ...trigger },
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "click",
	popupRole: "listbox",
	alwaysMounted: "only-after-open",
	axe: { popupProps: { "aria-label": "Options" } },
}));

describeListConformance("Select", () => ({
	demo: SelectDemo,
	// The List scrolls the items, so the suite sets its geometry: item-aligned positioning would set
	// its own. The trigger is labelled, as a page labels it.
	props: ({ root, items, disabledItems, onItemClick, listStyle, itemStyle }) => ({
		rootProps: root ?? {},
		triggerProps: { "aria-label": "Select" },
		positionerProps: { alignItemWithTrigger: false },
		listProps: { style: listStyle },
		itemProps: { style: itemStyle, onclick: onItemClick },
		items: items.map((label) => ({
			value: label,
			label,
			props: disabledItems.includes(label) ? { disabled: true } : undefined,
		})),
	}),
	itemRole: "option",
	outside: "Outside",
	selectable: true,
	restingFocus: "popup",
	modal: true,
	listEnd: "stop",
}));

describePositionerConformance("Select", () => ({
	demo: SelectDemo,
	// The Positioner centers the popup below the trigger, not over it. The trigger is labelled, as a
	// page labels it.
	props: ({ root, trigger, positioner, popup }) => ({
		open: root.open,
		triggerProps: { "aria-label": "Select", ...trigger },
		positionerProps: { align: "center", alignItemWithTrigger: false, ...positioner },
		popupProps: popup,
	}),
	axe: { popupProps: { "aria-label": "Options" } },
}));

/**
 * Select.Input as the conformance suite sees it: in the Popup of a filterable, open Root. It renders
 * an `<input>`, which takes no children; the Portal renders after mount only.
 */
const inputSetup: ConformanceSetup<SelectInputState> = {
	part: Select.Input as Component<Record<string, unknown>>,
	wrapper: SelectFilterInputWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "input",
	server: {
		part: { url: SELECT, name: "Select.Input" },
		wrapper: {
			url: new URL("./fixtures/select-filter-input-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	childless: true,
	clientOnly: true,
	axe: { props: { "aria-label": "Filter" } },
};

describeConformance("Select.Input", () => inputSetup);

/**
 * Select.Clear as the conformance suite sees it: beside the Input of a filterable, open Root whose
 * query isn't empty, so it renders. The Portal renders after mount only.
 */
const clearSetup: ConformanceSetup<SelectClearState> = {
	part: Select.Clear as Component<Record<string, unknown>>,
	wrapper: SelectFilterPartWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "button",
	server: {
		part: { url: SELECT, name: "Select.Clear" },
		wrapper: {
			url: new URL("./fixtures/select-filter-part-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	clientOnly: true,
};

describeConformance("Select.Clear", () => clearSetup);

/**
 * Select.Empty as the conformance suite sees it: in a filterable, open Root whose query matches no
 * item, so it renders. The Portal renders after mount only.
 */
const emptySetup: ConformanceSetup<SelectEmptyState> = {
	part: Select.Empty as Component<Record<string, unknown>>,
	wrapper: SelectFilterPartWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Empty" },
		wrapper: {
			url: new URL("./fixtures/select-filter-part-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Select.Empty", () => emptySetup);

describeFilterablePopupConformance("Select", () => ({
	demo: SelectFilterable,
	// The suite's letters, an input named "Filter", and no Clear or Empty beside it.
	props: ({
		root,
		open,
		openFixed,
		provider,
		popup,
		list,
		renderedLabel,
		onInputFocus,
		onAlphaClick,
		form,
		onSubmit,
	}) => ({
		open,
		openFixed,
		rootProps: root ?? {},
		providerProps: provider ?? {},
		popupProps: popup ?? {},
		listProps: list ?? {},
		renderedLabel,
		label: "Letter",
		clear: false,
		empty: null,
		inputProps: { "aria-label": "Filter", onfocus: onInputFocus },
		items: [
			{ value: "alpha", label: "Alpha", props: { onclick: onAlphaClick } },
			{ value: "beta", label: "Beta" },
			{ value: "gamma", label: "Gamma" },
		],
		form,
		onsubmit: onSubmit,
	}),
	itemRole: "option",
}));
