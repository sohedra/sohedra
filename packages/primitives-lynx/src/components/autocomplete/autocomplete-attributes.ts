// Autocomplete's styling hooks on Lynx: Combobox's parts render them, and the Trigger, InputGroup
// and Item ones leave out what an autocomplete never renders (a placeholder, a selection).
import {
	ComboboxArrowClasses,
	ComboboxBackdropClasses,
	ComboboxClearClasses,
	ComboboxInputClasses,
	ComboboxInputGroupClasses,
	ComboboxItemClasses,
	ComboboxPopupClasses,
	ComboboxPositionerCssVariables,
	ComboboxPositionerClasses,
	ComboboxTriggerClasses,
} from "../combobox/combobox-attributes.js";

const { placeholder: _triggerPlaceholder, ...trigger } = ComboboxTriggerClasses;
const { placeholder: _groupPlaceholder, ...inputGroup } = ComboboxInputGroupClasses;

/** The classes Autocomplete.Trigger renders. */
export const AutocompleteTriggerClasses = trigger;

/** The classes Autocomplete.InputGroup renders. */
export const AutocompleteInputGroupClasses = inputGroup;

/** The classes Autocomplete.Item renders. */
export const AutocompleteItemClasses = {
	/** Present when the item is highlighted. */
	highlighted: ComboboxItemClasses.highlighted,
	/** Present when the item is disabled. */
	disabled: ComboboxItemClasses.disabled,
} as const;

/** The classes Autocomplete.Arrow renders. */
export const AutocompleteArrowClasses = ComboboxArrowClasses;
/** The classes Autocomplete.Backdrop renders. */
export const AutocompleteBackdropClasses = ComboboxBackdropClasses;
/** The classes Autocomplete.Clear renders. */
export const AutocompleteClearClasses = ComboboxClearClasses;
/** The classes Autocomplete.Input renders. */
export const AutocompleteInputClasses = ComboboxInputClasses;
/** The classes Autocomplete.Popup renders. */
export const AutocompletePopupClasses = ComboboxPopupClasses;
/** The CSS variables Autocomplete.Positioner sets. */
export const AutocompletePositionerCssVariables = ComboboxPositionerCssVariables;
/** The classes Autocomplete.Positioner renders. */
export const AutocompletePositionerClasses = ComboboxPositionerClasses;
