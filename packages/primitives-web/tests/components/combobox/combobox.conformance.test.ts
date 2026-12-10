// Combobox (conformance):

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";

import type {
	ComboboxChipRemoveState,
	ComboboxChipState,
	ComboboxChipsState,
	ComboboxClearState,
	ComboboxEmptyState,
	ComboboxGroupLabelState,
	ComboboxGroupState,
	ComboboxInputGroupState,
	ComboboxInputState,
	ComboboxItemIndicatorState,
	ComboboxItemState,
	ComboboxLabelState,
	ComboboxListState,
	ComboboxPopupState,
	ComboboxPositionerState,
	ComboboxStatusState,
	ComboboxTriggerState,
} from "#lib/components/combobox/combobox-types.js";
import { Combobox } from "#lib/components/combobox/index.js";

import { describeListConformance } from "../../conformance/conformance-list.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import { describePopupConformance } from "../../conformance/conformance-popup.js";
import { describePositionerConformance } from "../../conformance/conformance-positioner.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import ComboboxChipWrapper from "./fixtures/combobox-chip-wrapper.svelte";
import ComboboxChipsWrapper from "./fixtures/combobox-chips-wrapper.svelte";
import ComboboxClearWrapper from "./fixtures/combobox-clear-wrapper.svelte";
import ComboboxEmptyWrapper from "./fixtures/combobox-empty-wrapper.svelte";
import ComboboxGroupWrapper from "./fixtures/combobox-group-wrapper.svelte";
import ComboboxItemWrapper from "./fixtures/combobox-item-wrapper.svelte";
import ComboboxItemsRootWrapper from "./fixtures/combobox-items-root-wrapper.svelte";
import ComboboxLabelWrapper from "./fixtures/combobox-label-wrapper.svelte";
import ComboboxListConformance from "./fixtures/combobox-list-conformance.svelte";
import ComboboxOpenRootWrapper from "./fixtures/combobox-open-root-wrapper.svelte";
import ComboboxPopupConformance from "./fixtures/combobox-popup-conformance.svelte";
import ComboboxPortalWrapper from "./fixtures/combobox-portal-wrapper.svelte";
import ComboboxPositionerConformance from "./fixtures/combobox-positioner-conformance.svelte";
import ComboboxPositionerWrapper from "./fixtures/combobox-positioner-wrapper.svelte";
import ComboboxRootWrapper from "./fixtures/combobox-root-wrapper.svelte";

/** The combobox entry, where the server finds each part. */
const COMBOBOX = new URL("../../../src/components/combobox/index.ts", import.meta.url).href;

/** An item rendered without the listbox it belongs in, as the wrappers leave it. */
const OPTION_ALONE = {
	"aria-required-parent":
		"the wrapper renders the item without the listbox an option belongs in; combobox.a11y.test.ts renders it in an open combobox",
};

/** `data-popup-open` on a control while the root is open. */
const POPUP_OPEN = {
	attribute: "data-popup-open",
	on: { open: true },
	off: { open: false },
	isOn: (state: { open: boolean }) => state.open,
};

const inputSetup: ConformanceSetup<ComboboxInputState> = {
	part: Combobox.Input as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "input",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Input" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	childless: true,
	state: POPUP_OPEN,
	axe: { props: { "aria-label": "Search" } },
};

describeConformance("Combobox.Input", () => inputSetup);

const inputGroupSetup: ConformanceSetup<ComboboxInputGroupState> = {
	part: Combobox.InputGroup as Component<Record<string, unknown>>,
	wrapper: ComboboxItemsRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.InputGroup" },
		wrapper: {
			url: new URL("./fixtures/combobox-items-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: POPUP_OPEN,
};

describeConformance("Combobox.InputGroup", () => inputGroupSetup);

const triggerSetup: ConformanceSetup<ComboboxTriggerState> = {
	part: Combobox.Trigger as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	// The `button: true`: rendered as a `<button>`, the trigger is a native button.
	defaultTag: "button",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Trigger" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: POPUP_OPEN,
	// A combobox isn't named by its content.
	axe: { props: { "aria-label": "Open" } },
};

describeConformance("Combobox.Trigger", () => triggerSetup);

const clearSetup: ConformanceSetup<ComboboxClearState> = {
	part: Combobox.Clear as Component<Record<string, unknown>>,
	wrapper: ComboboxClearWrapper as Component<ConformanceWrapperProps>,
	// A click clears the value, which unmounts the button: kept mounted, the suite's next event
	// still reaches it.
	props: { keepMounted: true },
	defaultTag: "button",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Clear" },
		wrapper: {
			url: new URL("./fixtures/combobox-clear-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: POPUP_OPEN,
};

describeConformance("Combobox.Clear", () => clearSetup);

const labelSetup: ConformanceSetup<ComboboxLabelState> = {
	part: Combobox.Label as Component<Record<string, unknown>>,
	wrapper: ComboboxLabelWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Label" },
		wrapper: {
			url: new URL("./fixtures/combobox-label-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Label", () => labelSetup);

const listSetup: ConformanceSetup<ComboboxListState> = {
	part: Combobox.List as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.List" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	axe: {
		props: { "aria-label": "Options" },
		disable: {
			"aria-required-children":
				"the wrapper renders the list without items; combobox.a11y.test.ts renders it with options",
		},
	},
};

describeConformance("Combobox.List", () => listSetup);

const statusSetup: ConformanceSetup<ComboboxStatusState> = {
	part: Combobox.Status as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Status" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Status", () => statusSetup);

const itemSetup: ConformanceSetup<ComboboxItemState> = {
	part: Combobox.Item as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Item" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	idsAssignedOnMount: true,
	axe: { disable: OPTION_ALONE },
};

describeConformance("Combobox.Item", () => itemSetup);

const itemIndicatorSetup: ConformanceSetup<ComboboxItemIndicatorState> = {
	part: Combobox.ItemIndicator as Component<Record<string, unknown>>,
	wrapper: ComboboxItemWrapper as Component<ConformanceWrapperProps>,
	props: { keepMounted: true },
	defaultTag: "span",
	server: {
		part: { url: COMBOBOX, name: "Combobox.ItemIndicator" },
		wrapper: {
			url: new URL("./fixtures/combobox-item-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	idsAssignedOnMount: true,
	axe: {
		disable: {
			...OPTION_ALONE,
			"aria-toggle-field-name":
				"the wrapper renders the item with only its (hidden) indicator, so it has no text; combobox.a11y.test.ts renders items with text",
		},
	},
};

describeConformance("Combobox.ItemIndicator", () => itemIndicatorSetup);

const groupSetup: ConformanceSetup<ComboboxGroupState> = {
	part: Combobox.Group as Component<Record<string, unknown>>,
	wrapper: ComboboxOpenRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Group" },
		wrapper: {
			url: new URL("./fixtures/combobox-open-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Group", () => groupSetup);

const groupLabelSetup: ConformanceSetup<ComboboxGroupLabelState> = {
	part: Combobox.GroupLabel as Component<Record<string, unknown>>,
	wrapper: ComboboxGroupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.GroupLabel" },
		wrapper: {
			url: new URL("./fixtures/combobox-group-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.GroupLabel", () => groupLabelSetup);

const chipsSetup: ConformanceSetup<ComboboxChipsState> = {
	part: Combobox.Chips as Component<Record<string, unknown>>,
	wrapper: ComboboxRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Chips" },
		wrapper: {
			url: new URL("./fixtures/combobox-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Chips", () => chipsSetup);

const chipSetup: ConformanceSetup<ComboboxChipState> = {
	part: Combobox.Chip as Component<Record<string, unknown>>,
	wrapper: ComboboxChipsWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Chip" },
		wrapper: {
			url: new URL("./fixtures/combobox-chips-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.Chip", () => chipSetup);

const chipRemoveSetup: ConformanceSetup<ComboboxChipRemoveState> = {
	part: Combobox.ChipRemove as Component<Record<string, unknown>>,
	wrapper: ComboboxChipWrapper as Component<ConformanceWrapperProps>,
	// The `button: true`: rendered as a `<button>`, the remove button is a native button.
	defaultTag: "button",
	server: {
		part: { url: COMBOBOX, name: "Combobox.ChipRemove" },
		wrapper: {
			url: new URL("./fixtures/combobox-chip-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Combobox.ChipRemove", () => chipRemoveSetup);

const positionerSetup: ConformanceSetup<ComboboxPositionerState> = {
	part: Combobox.Positioner as Component<Record<string, unknown>>,
	wrapper: ComboboxPortalWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Positioner" },
		wrapper: {
			url: new URL("./fixtures/combobox-portal-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Combobox.Positioner", () => positionerSetup);

const popupSetup: ConformanceSetup<ComboboxPopupState> = {
	part: Combobox.Popup as Component<Record<string, unknown>>,
	wrapper: ComboboxPositionerWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Popup" },
		wrapper: {
			url: new URL("./fixtures/combobox-positioner-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
	// Without an input, the input counts as inside the popup, which is then a dialog.
	axe: { props: { "aria-label": "Options" } },
};

describeConformance("Combobox.Popup", () => popupSetup);

const emptySetup: ConformanceSetup<ComboboxEmptyState> = {
	part: Combobox.Empty as Component<Record<string, unknown>>,
	wrapper: ComboboxEmptyWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: COMBOBOX, name: "Combobox.Empty" },
		wrapper: {
			url: new URL("./fixtures/combobox-empty-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	clientOnly: true,
};

describeConformance("Combobox.Empty", () => emptySetup);

describePopupConformance("Combobox", () => ({
	demo: ComboboxPopupConformance,
	// `open` goes to the fixture's own `open` (bound to the Root); the `popup` props go to the List,
	// which carries the listbox role.
	props: ({ root: { open, ...rootProps } = {}, portal, popup }) => ({
		open,
		rootProps,
		portalProps: portal,
		popupProps: popup,
	}),
	triggerAction: "click",
	popupRole: "listbox",
	combobox: true,
	openReason: REASONS.inputPress,
	// The List carries the popup props and has no exit state.
	exitAnimation: false,
}));

// The input keeps focus and the highlight is `aria-activedescendant`; Home and End move the caret;
// typing filters instead of a typeahead; past either end the highlight leaves the list.
describeListConformance("Combobox", () => ({
	demo: ComboboxListConformance,
	props: (parts) => parts,
	itemRole: "option",
	outside: "After",
	focusModel: "virtual",
	homeEnd: false,
	selectable: true,
	spaceActivates: false,
	enterSpaceOpen: false,
	typeahead: false,
	restingFocus: "trigger",
	modal: false,
	triggerClickCloses: false,
	listEnd: "escape",
	axe: {
		disable: {
			"aria-hidden-focus":
				"an open typeable combobox hides the page outside it from assistive technology, which includes the suite's focusable Before and After buttons",
		},
	},
}));

describePositionerConformance("Combobox", () => ({
	demo: ComboboxPositionerConformance,
	props: ({ root, trigger, positioner, popup }) => ({ root, trigger, positioner, popup }),
	axe: {
		popupProps: { "aria-label": "Options" },
		disable: {
			"aria-required-attr":
				"the fixture has no Combobox.List, so the open input's `aria-controls` has no listbox to name; combobox.a11y.test.ts renders one",
		},
	},
}));
