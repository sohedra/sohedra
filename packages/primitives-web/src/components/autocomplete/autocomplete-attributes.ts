// Autocomplete's styling hooks on the web: Combobox's parts render them, and the Trigger, InputGroup
// and Item ones leave out what an autocomplete never renders (a placeholder, a selection).
import {
	ComboboxArrowDataAttributes,
	ComboboxBackdropDataAttributes,
	ComboboxClearDataAttributes,
	ComboboxInputDataAttributes,
	ComboboxInputGroupDataAttributes,
	ComboboxItemDataAttributes,
	ComboboxPopupDataAttributes,
	ComboboxPositionerCssVariables,
	ComboboxPositionerDataAttributes,
	ComboboxSeparatorDataAttributes,
	ComboboxTriggerDataAttributes,
} from "../combobox/combobox-attributes.js";

const { placeholder: _triggerPlaceholder, ...trigger } = ComboboxTriggerDataAttributes;
const { placeholder: _groupPlaceholder, ...inputGroup } = ComboboxInputGroupDataAttributes;

/** The data attributes Autocomplete.Trigger renders. */
export const AutocompleteTriggerDataAttributes = trigger;

/** The data attributes Autocomplete.InputGroup renders. */
export const AutocompleteInputGroupDataAttributes = inputGroup;

/** The data attributes Autocomplete.Item renders. */
export const AutocompleteItemDataAttributes = {
	/** Present when the item is highlighted. */
	highlighted: ComboboxItemDataAttributes.highlighted,
	/** Present when the item is disabled. */
	disabled: ComboboxItemDataAttributes.disabled,
} as const;

/** The data attributes Autocomplete.Arrow renders. */
export const AutocompleteArrowDataAttributes = ComboboxArrowDataAttributes;
/** The data attributes Autocomplete.Backdrop renders. */
export const AutocompleteBackdropDataAttributes = ComboboxBackdropDataAttributes;
/** The data attributes Autocomplete.Clear renders. */
export const AutocompleteClearDataAttributes = ComboboxClearDataAttributes;
/** The data attributes Autocomplete.Input renders. */
export const AutocompleteInputDataAttributes = ComboboxInputDataAttributes;
/** The data attributes Autocomplete.Popup renders. */
export const AutocompletePopupDataAttributes = ComboboxPopupDataAttributes;
/** The CSS variables Autocomplete.Positioner sets. */
export const AutocompletePositionerCssVariables = ComboboxPositionerCssVariables;
/** The data attributes Autocomplete.Positioner renders. */
export const AutocompletePositionerDataAttributes = ComboboxPositionerDataAttributes;
/** The data attributes Autocomplete.Separator renders. */
export const AutocompleteSeparatorDataAttributes = ComboboxSeparatorDataAttributes;
