// The package's runtime contract: every name the package entry exports, each component entry's
// namespace and styling hooks (the package entry's own objects), the parts components share, and
// the handles namespaces create.
import { describe, expect, it } from "vitest";

import * as library from "#lib/index.js";

/**
 * A component entry: its namespace, and each styling-hook group's keys, space-separated. A key's
 * attribute is `data-<key in kebab case>`, its CSS variable `--<key in kebab case>`, unless the
 * key is written `key=<name>`.
 */
type Entry = {
	namespace: string;
	/** Other names besides the namespace and the hooks. */
	also?: string[];
	/** The namespace's members; none for a component exported alone. */
	members?: string;
	hooks?: Record<string, string>;
};

const ENTRIES: Record<string, Entry> = {
	accordion: {
		namespace: "Accordion",
		members: "Header Item Panel Root Trigger",
		hooks: {
			AccordionHeaderDataAttributes: "index disabled open",
			AccordionItemDataAttributes: "index disabled open",
			AccordionPanelCssVariables: "accordionPanelHeight accordionPanelWidth",
			AccordionPanelDataAttributes: "index open orientation disabled startingStyle endingStyle",
			AccordionRootDataAttributes: "disabled orientation",
			AccordionTriggerDataAttributes: "index panelOpen disabled",
		},
	},
	"alert-dialog": {
		namespace: "AlertDialog",
		members:
			"Backdrop Close Description Handle Popup Portal Root Title Trigger Viewport createHandle",
		hooks: {
			AlertDialogBackdropDataAttributes: "open closed startingStyle endingStyle",
			AlertDialogCloseDataAttributes: "disabled",
			AlertDialogPopupCssVariables: "nestedDialogs",
			AlertDialogPopupDataAttributes:
				"open closed startingStyle endingStyle nested nestedDialogOpen",
			AlertDialogTriggerDataAttributes: "disabled popupOpen",
			AlertDialogViewportDataAttributes:
				"open closed startingStyle endingStyle nested nestedDialogOpen",
		},
	},
	autocomplete: {
		namespace: "Autocomplete",
		members:
			"Arrow Backdrop Clear Collection Empty Group GroupLabel Icon Input InputGroup Item List Popup Portal Positioner Root Row Separator Status Trigger Value useFilter useFilteredItems",
		hooks: {
			AutocompleteArrowDataAttributes: "open closed side align uncentered",
			AutocompleteBackdropDataAttributes: "open closed startingStyle endingStyle",
			AutocompleteClearDataAttributes: "popupOpen disabled visible startingStyle endingStyle",
			AutocompleteInputDataAttributes:
				"popupOpen pressed disabled readonly popupSide required valid invalid touched dirty filled focused listEmpty",
			AutocompleteInputGroupDataAttributes:
				"popupOpen pressed disabled readonly popupSide valid invalid touched dirty filled focused listEmpty",
			AutocompleteItemDataAttributes: "highlighted disabled",
			AutocompletePopupDataAttributes:
				"open closed startingStyle endingStyle side align anchorHidden empty instant",
			AutocompletePositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin",
			AutocompletePositionerDataAttributes: "open closed anchorHidden side align empty instant",
			AutocompleteSeparatorDataAttributes: "orientation",
			AutocompleteTriggerDataAttributes:
				"popupOpen pressed disabled readonly popupSide required valid invalid touched dirty filled focused listEmpty",
		},
	},
	avatar: {
		namespace: "Avatar",
		members: "Fallback Image Root",
		hooks: {
			AvatarImageDataAttributes: "loading error startingStyle endingStyle",
		},
	},
	button: {
		namespace: "Button",
		hooks: {
			ButtonDataAttributes: "disabled",
		},
	},
	"checkbox-group": {
		namespace: "CheckboxGroup",
		hooks: {
			CheckboxGroupDataAttributes: "disabled",
		},
	},
	checkbox: {
		namespace: "Checkbox",
		members: "Indicator Root",
		hooks: {
			CheckboxIndicatorDataAttributes:
				"checked unchecked indeterminate disabled readonly required startingStyle endingStyle valid invalid touched dirty filled focused",
			CheckboxRootDataAttributes:
				"checked unchecked indeterminate disabled readonly required valid invalid touched dirty filled focused",
		},
	},
	collapsible: {
		namespace: "Collapsible",
		members: "Panel Root Trigger",
		hooks: {
			CollapsiblePanelCssVariables: "collapsiblePanelHeight collapsiblePanelWidth",
			CollapsiblePanelDataAttributes: "open closed startingStyle endingStyle",
			CollapsibleRootDataAttributes: "open closed startingStyle endingStyle",
			CollapsibleTriggerDataAttributes: "panelOpen disabled",
		},
	},
	combobox: {
		namespace: "Combobox",
		members:
			"Arrow Backdrop Chip ChipRemove Chips Clear Collection Empty Group GroupLabel Icon Input InputGroup Item ItemIndicator Label List Popup Portal Positioner Root Row Separator Status Trigger Value createItems useFilter useFilteredItems",
		hooks: {
			ComboboxArrowDataAttributes: "open closed side align uncentered",
			ComboboxBackdropDataAttributes: "open closed startingStyle endingStyle",
			ComboboxClearDataAttributes: "popupOpen disabled visible startingStyle endingStyle",
			ComboboxInputDataAttributes:
				"popupOpen pressed disabled readonly popupSide required valid invalid touched dirty filled focused listEmpty",
			ComboboxInputGroupDataAttributes:
				"popupOpen pressed disabled readonly popupSide valid invalid touched dirty filled focused listEmpty placeholder",
			ComboboxItemDataAttributes: "selected highlighted disabled",
			ComboboxItemIndicatorDataAttributes: "startingStyle endingStyle",
			ComboboxPopupDataAttributes:
				"open closed startingStyle endingStyle side align anchorHidden empty instant",
			ComboboxPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin",
			ComboboxPositionerDataAttributes: "open closed anchorHidden side align empty instant",
			ComboboxSeparatorDataAttributes: "orientation",
			ComboboxTriggerDataAttributes:
				"popupOpen pressed disabled readonly popupSide required valid invalid touched dirty filled focused listEmpty placeholder",
		},
	},
	"context-menu": {
		namespace: "ContextMenu",
		members:
			"Arrow Backdrop CheckboxItem CheckboxItemIndicator Group GroupLabel Item LinkItem Popup Portal Positioner RadioGroup RadioItem RadioItemIndicator Root Separator SubmenuRoot SubmenuTrigger Trigger",
		hooks: {
			ContextMenuArrowDataAttributes: "open closed side align uncentered",
			ContextMenuBackdropDataAttributes: "open closed startingStyle endingStyle",
			ContextMenuCheckboxItemDataAttributes: "checked unchecked highlighted disabled",
			ContextMenuCheckboxItemIndicatorDataAttributes:
				"checked unchecked highlighted disabled startingStyle endingStyle",
			ContextMenuItemDataAttributes: "highlighted disabled",
			ContextMenuLinkItemDataAttributes: "highlighted",
			ContextMenuPopupDataAttributes:
				"open closed startingStyle endingStyle side align instant nested",
			ContextMenuPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			ContextMenuPositionerDataAttributes: "open closed anchorHidden side align instant nested",
			ContextMenuRadioGroupDataAttributes: "disabled",
			ContextMenuRadioItemDataAttributes: "checked unchecked highlighted disabled",
			ContextMenuRadioItemIndicatorDataAttributes:
				"checked unchecked highlighted disabled startingStyle endingStyle",
			ContextMenuSeparatorDataAttributes: "orientation",
			ContextMenuSubmenuTriggerDataAttributes: "popupOpen highlighted disabled",
			ContextMenuTriggerDataAttributes: "popupOpen pressed",
		},
	},
	"csp-provider": {
		namespace: "CSPProvider",
	},
	dialog: {
		namespace: "Dialog",
		members:
			"Backdrop Close Description Handle Popup Portal Root Title Trigger Viewport createHandle",
		hooks: {
			DialogBackdropDataAttributes: "open closed startingStyle endingStyle",
			DialogCloseDataAttributes: "disabled",
			DialogPopupCssVariables: "nestedDialogs",
			DialogPopupDataAttributes: "open closed startingStyle endingStyle nested nestedDialogOpen",
			DialogTriggerDataAttributes: "disabled popupOpen",
			DialogViewportDataAttributes: "open closed startingStyle endingStyle nested nestedDialogOpen",
		},
	},
	"direction-provider": {
		namespace: "DirectionProvider",
		also: ["useDirection"],
	},
	drawer: {
		namespace: "Drawer",
		members:
			"Backdrop Close Content Description Handle Indent IndentBackground Popup Portal Provider Root SwipeArea Title Trigger Viewport VirtualKeyboardProvider createHandle",
		hooks: {
			DrawerBackdropCssVariables: "swipeProgress=--drawer-swipe-progress",
			DrawerBackdropDataAttributes: "open closed startingStyle endingStyle",
			DrawerCloseDataAttributes: "disabled",
			DrawerPopupCssVariables:
				"nestedDrawers height=--drawer-height frontmostHeight=--drawer-frontmost-height swipeMovementX=--drawer-swipe-movement-x swipeMovementY=--drawer-swipe-movement-y snapPointOffset=--drawer-snap-point-offset swipeStrength=--drawer-swipe-strength",
			DrawerPopupDataAttributes:
				"open closed startingStyle endingStyle expanded nestedDrawerOpen nestedDrawerSwiping swipeDismiss swipeDirection swiping",
			DrawerSwipeAreaDataAttributes: "open closed disabled swipeDirection swiping",
			DrawerTriggerDataAttributes: "disabled popupOpen",
			DrawerViewportCssVariables: "keyboardInset=--drawer-keyboard-inset",
			DrawerViewportDataAttributes: "open closed startingStyle endingStyle nested",
		},
	},
	field: {
		namespace: "Field",
		members: "Control Description Error Item Label Root Validity",
		hooks: {
			FieldControlDataAttributes: "disabled touched dirty valid invalid filled focused",
			FieldDescriptionDataAttributes: "disabled touched dirty valid invalid filled focused",
			FieldErrorDataAttributes:
				"disabled touched dirty valid invalid filled focused startingStyle endingStyle",
			FieldItemDataAttributes: "disabled touched dirty valid invalid filled focused",
			FieldLabelDataAttributes: "disabled touched dirty valid invalid filled focused",
			FieldRootDataAttributes: "disabled touched dirty valid invalid filled focused",
		},
	},
	fieldset: {
		namespace: "Fieldset",
		members: "Legend Root",
		hooks: {
			FieldsetLegendDataAttributes: "disabled",
		},
	},
	form: {
		namespace: "Form",
	},
	input: {
		namespace: "Input",
		hooks: {
			InputDataAttributes: "disabled valid invalid touched dirty filled focused",
		},
	},
	menu: {
		namespace: "Menu",
		members:
			"Arrow Backdrop CheckboxItem CheckboxItemIndicator Clear Empty FilterProvider Group GroupLabel Handle Input Item LinkItem List Popup Portal Positioner RadioGroup RadioItem RadioItemIndicator Root Separator SubmenuRoot SubmenuTrigger Trigger Viewport createHandle useFilter",
		hooks: {
			MenuArrowDataAttributes: "open closed side align uncentered",
			MenuBackdropDataAttributes: "open closed startingStyle endingStyle",
			MenuCheckboxItemDataAttributes: "checked unchecked highlighted disabled",
			MenuCheckboxItemIndicatorDataAttributes:
				"checked unchecked highlighted disabled startingStyle endingStyle",
			MenuClearDataAttributes: "disabled",
			MenuInputDataAttributes: "highlighted",
			MenuItemDataAttributes: "highlighted disabled",
			MenuLinkItemDataAttributes: "highlighted",
			MenuPopupDataAttributes: "open closed startingStyle endingStyle side align instant nested",
			MenuPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			MenuPositionerDataAttributes: "open closed anchorHidden side align instant nested",
			MenuRadioGroupDataAttributes: "disabled",
			MenuRadioItemDataAttributes: "checked unchecked highlighted disabled",
			MenuRadioItemIndicatorDataAttributes:
				"checked unchecked highlighted disabled startingStyle endingStyle",
			MenuSeparatorDataAttributes: "orientation",
			MenuSubmenuTriggerDataAttributes: "popupOpen highlighted disabled",
			MenuTriggerDataAttributes: "popupOpen pressed disabled",
			MenuViewportCssVariables: "popupWidth popupHeight",
			MenuViewportDataAttributes: "current previous activationDirection transitioning instant",
		},
	},
	menubar: {
		namespace: "Menubar",
		hooks: {
			MenubarDataAttributes: "modal orientation hasSubmenuOpen",
		},
	},
	meter: {
		namespace: "Meter",
		members: "Indicator Label Root Track Value",
	},
	"navigation-menu": {
		namespace: "NavigationMenu",
		members:
			"Arrow Backdrop Content Icon Item Link List Popup Portal Positioner Root Trigger Viewport",
		hooks: {
			NavigationMenuArrowDataAttributes: "open closed side align uncentered",
			NavigationMenuBackdropDataAttributes: "open closed startingStyle endingStyle",
			NavigationMenuContentDataAttributes:
				"open closed startingStyle endingStyle activationDirection",
			NavigationMenuIconDataAttributes: "popupOpen",
			NavigationMenuLinkDataAttributes: "active",
			NavigationMenuPopupCssVariables: "popupWidth popupHeight",
			NavigationMenuPopupDataAttributes:
				"open closed startingStyle endingStyle anchorHidden side align",
			NavigationMenuPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			NavigationMenuPositionerDataAttributes: "open closed anchorHidden side align instant",
			NavigationMenuTriggerDataAttributes: "popupOpen pressed disabled",
		},
	},
	"number-field": {
		namespace: "NumberField",
		members: "Decrement Group Increment Input Root ScrubArea ScrubAreaCursor",
		hooks: {
			NumberFieldDecrementDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldGroupDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldIncrementDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldInputDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldRootDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldScrubAreaCursorDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
			NumberFieldScrubAreaDataAttributes:
				"scrubbing disabled readonly required valid invalid touched dirty filled focused",
		},
	},
	"otp-field": {
		namespace: "OTPField",
		members: "Input Root Separator",
		hooks: {
			OTPFieldInputDataAttributes:
				"complete filled disabled readonly required valid invalid touched dirty focused",
			OTPFieldRootDataAttributes:
				"complete disabled readonly required valid invalid touched dirty filled focused",
			OTPFieldSeparatorDataAttributes: "orientation",
		},
	},
	"password-field": {
		namespace: "PasswordField",
		members: "Group Input Root Toggle ToggleIndicator",
		hooks: {
			PasswordFieldGroupDataAttributes:
				"revealed disabled valid invalid touched dirty filled focused",
			PasswordFieldInputDataAttributes:
				"revealed disabled valid invalid touched dirty filled focused",
			PasswordFieldToggleDataAttributes: "revealed disabled",
			PasswordFieldToggleIndicatorDataAttributes: "revealed disabled startingStyle endingStyle",
		},
	},
	popover: {
		namespace: "Popover",
		members:
			"Arrow Backdrop Close Description Handle Popup Portal Positioner Root Title Trigger Viewport createHandle",
		hooks: {
			PopoverArrowDataAttributes: "open closed side align uncentered",
			PopoverBackdropDataAttributes: "open closed startingStyle endingStyle",
			PopoverPopupCssVariables: "popupWidth popupHeight",
			PopoverPopupDataAttributes: "open closed startingStyle endingStyle side align instant",
			PopoverPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			PopoverPositionerDataAttributes: "open closed anchorHidden side align instant",
			PopoverTriggerDataAttributes: "popupOpen pressed disabled",
			PopoverViewportCssVariables: "popupWidth popupHeight",
			PopoverViewportDataAttributes: "current previous activationDirection transitioning instant",
		},
	},
	"preview-card": {
		namespace: "PreviewCard",
		members: "Arrow Backdrop Handle Popup Portal Positioner Root Trigger Viewport createHandle",
		hooks: {
			PreviewCardArrowDataAttributes: "open closed side align uncentered",
			PreviewCardBackdropDataAttributes: "open closed startingStyle endingStyle",
			PreviewCardPopupDataAttributes: "open closed startingStyle endingStyle side align",
			PreviewCardPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			PreviewCardPositionerDataAttributes: "open closed anchorHidden side align",
			PreviewCardTriggerDataAttributes: "popupOpen",
			PreviewCardViewportCssVariables: "popupWidth popupHeight",
			PreviewCardViewportDataAttributes:
				"current previous activationDirection transitioning instant",
		},
	},
	progress: {
		namespace: "Progress",
		members: "Indicator Label Root Track Value",
		hooks: {
			ProgressIndicatorDataAttributes: "complete indeterminate progressing",
			ProgressLabelDataAttributes: "complete indeterminate progressing",
			ProgressRootDataAttributes: "complete indeterminate progressing",
			ProgressTrackDataAttributes: "complete indeterminate progressing",
			ProgressValueDataAttributes: "complete indeterminate progressing",
		},
	},
	"radio-group": {
		namespace: "RadioGroup",
		hooks: {
			RadioGroupDataAttributes: "disabled",
		},
	},
	radio: {
		namespace: "Radio",
		members: "Indicator Root",
		hooks: {
			RadioIndicatorDataAttributes:
				"checked unchecked disabled readonly required startingStyle endingStyle valid invalid touched dirty filled focused",
			RadioRootDataAttributes:
				"checked unchecked disabled readonly required valid invalid touched dirty filled focused",
		},
	},
	"scroll-area": {
		namespace: "ScrollArea",
		members: "Content Corner Root Scrollbar Thumb Viewport",
		hooks: {
			ScrollAreaContentDataAttributes:
				"scrolling hasOverflowX hasOverflowY overflowXStart overflowXEnd overflowYStart overflowYEnd",
			ScrollAreaRootCssVariables: "scrollAreaCornerHeight scrollAreaCornerWidth",
			ScrollAreaRootDataAttributes:
				"scrolling hasOverflowX hasOverflowY overflowXStart overflowXEnd overflowYStart overflowYEnd",
			ScrollAreaScrollbarCssVariables: "scrollAreaThumbHeight scrollAreaThumbWidth",
			ScrollAreaScrollbarDataAttributes:
				"orientation hovering scrolling hasOverflowX hasOverflowY overflowXStart overflowXEnd overflowYStart overflowYEnd",
			ScrollAreaThumbDataAttributes: "orientation scrolling",
			ScrollAreaViewportCssVariables:
				"scrollAreaOverflowXStart scrollAreaOverflowXEnd scrollAreaOverflowYStart scrollAreaOverflowYEnd",
			ScrollAreaViewportDataAttributes:
				"scrolling hasOverflowX hasOverflowY overflowXStart overflowXEnd overflowYStart overflowYEnd",
		},
	},
	select: {
		namespace: "Select",
		members:
			"Arrow Backdrop Clear Empty FilterProvider Group GroupLabel Icon Input Item ItemIndicator ItemText Label List Popup Portal Positioner Root ScrollDownArrow ScrollUpArrow Separator Trigger Value useFilter",
		hooks: {
			SelectArrowDataAttributes: "open closed side align uncentered",
			SelectBackdropDataAttributes: "open closed startingStyle endingStyle",
			SelectClearDataAttributes: "disabled",
			SelectIconDataAttributes: "popupOpen",
			SelectInputDataAttributes: "highlighted",
			SelectItemDataAttributes: "selected highlighted disabled",
			SelectItemIndicatorDataAttributes: "startingStyle endingStyle",
			SelectPopupDataAttributes: "open closed startingStyle endingStyle side align instant",
			SelectPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin",
			SelectPositionerDataAttributes: "open closed anchorHidden side align instant",
			SelectScrollDownArrowDataAttributes: "startingStyle endingStyle direction visible side",
			SelectScrollUpArrowDataAttributes: "startingStyle endingStyle direction visible side",
			SelectSeparatorDataAttributes: "orientation",
			SelectTriggerDataAttributes:
				"popupOpen pressed disabled readonly popupSide required valid invalid touched dirty filled focused placeholder",
			SelectValueDataAttributes: "placeholder",
		},
	},
	separator: {
		namespace: "Separator",
		hooks: {
			SeparatorDataAttributes: "orientation",
		},
	},
	slider: {
		namespace: "Slider",
		members: "Control Indicator Label Root Thumb Track Value",
		hooks: {
			SliderControlDataAttributes:
				"dragging orientation disabled valid invalid touched dirty focused",
			SliderIndicatorDataAttributes:
				"dragging orientation disabled valid invalid touched dirty focused",
			SliderRootDataAttributes: "dragging orientation disabled valid invalid touched dirty focused",
			SliderThumbDataAttributes:
				"index dragging orientation disabled valid invalid touched dirty focused",
			SliderTrackDataAttributes:
				"dragging orientation disabled valid invalid touched dirty focused",
			SliderValueDataAttributes:
				"dragging orientation disabled valid invalid touched dirty focused",
		},
	},
	switch: {
		namespace: "Switch",
		members: "Root Thumb",
		hooks: {
			SwitchRootDataAttributes:
				"checked unchecked disabled readonly required valid invalid touched dirty filled focused",
			SwitchThumbDataAttributes:
				"checked unchecked disabled readonly required valid invalid touched dirty filled focused",
		},
	},
	tabs: {
		namespace: "Tabs",
		members: "Indicator List Panel Root Tab",
		hooks: {
			TabsIndicatorCssVariables:
				"activeTabLeft activeTabRight activeTabTop activeTabBottom activeTabWidth activeTabHeight",
			TabsIndicatorDataAttributes: "activationDirection orientation",
			TabsListDataAttributes: "activationDirection orientation",
			TabsPanelDataAttributes:
				"index activationDirection orientation hidden startingStyle endingStyle",
			TabsRootDataAttributes: "activationDirection orientation",
			TabsTabDataAttributes: "activationDirection orientation disabled active",
		},
	},
	toast: {
		namespace: "Toast",
		members:
			"Action Arrow Close Content Description Portal Positioner Provider Root Title Viewport createToastManager useToastManager",
		hooks: {
			ToastActionDataAttributes: "type",
			ToastArrowDataAttributes: "side align uncentered",
			ToastCloseDataAttributes: "type",
			ToastContentDataAttributes: "expanded behind",
			ToastDescriptionDataAttributes: "type",
			ToastPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin",
			ToastPositionerDataAttributes: "anchorHidden side align",
			ToastRootCssVariables:
				"index=--toast-index offsetY=--toast-offset-y height=--toast-height swipeMovementX=--toast-swipe-movement-x swipeMovementY=--toast-swipe-movement-y",
			ToastRootDataAttributes:
				"expanded limited type swiping swipeDirection startingStyle endingStyle",
			ToastTitleDataAttributes: "type",
			ToastViewportCssVariables: "frontmostHeight=--toast-frontmost-height",
			ToastViewportDataAttributes: "expanded",
		},
	},
	"toggle-group": {
		namespace: "ToggleGroup",
		hooks: {
			ToggleGroupDataAttributes: "disabled orientation multiple",
		},
	},
	toggle: {
		namespace: "Toggle",
		hooks: {
			ToggleDataAttributes: "pressed disabled",
		},
	},
	toolbar: {
		namespace: "Toolbar",
		members: "Button Group Input Link Root Separator",
		hooks: {
			ToolbarButtonDataAttributes: "disabled orientation focusable",
			ToolbarGroupDataAttributes: "disabled orientation",
			ToolbarInputDataAttributes: "disabled orientation focusable",
			ToolbarLinkDataAttributes: "orientation",
			ToolbarRootDataAttributes: "disabled orientation",
			ToolbarSeparatorDataAttributes: "orientation",
		},
	},
	tooltip: {
		namespace: "Tooltip",
		members: "Arrow Handle Popup Portal Positioner Provider Root Trigger Viewport createHandle",
		hooks: {
			TooltipArrowDataAttributes: "open closed side align uncentered instant",
			TooltipPopupDataAttributes: "open closed startingStyle endingStyle side align instant",
			TooltipPositionerCssVariables:
				"availableWidth availableHeight anchorWidth anchorHeight transformOrigin positionerWidth positionerHeight",
			TooltipPositionerDataAttributes: "open closed anchorHidden side align",
			TooltipTriggerDataAttributes: "popupOpen triggerDisabled",
			TooltipViewportCssVariables: "popupWidth popupHeight",
			TooltipViewportDataAttributes: "current previous activationDirection transitioning instant",
		},
	},
};

/** Parts one component takes from another, as the same object. */
const SHARED = [
	"AlertDialog.Backdrop Dialog.Backdrop",
	"AlertDialog.Close Dialog.Close",
	"AlertDialog.Description Dialog.Description",
	"AlertDialog.Popup Dialog.Popup",
	"AlertDialog.Portal Dialog.Portal",
	"AlertDialog.Title Dialog.Title",
	"AlertDialog.Trigger Dialog.Trigger",
	"AlertDialog.Viewport Dialog.Viewport",
	"Drawer.Trigger Dialog.Trigger",
	"Drawer.Portal Dialog.Portal",
	"Drawer.Title Dialog.Title",
	"Drawer.Description Dialog.Description",
	"Drawer.Close Dialog.Close",
	"Autocomplete.Input Combobox.Input",
	"Autocomplete.InputGroup Combobox.InputGroup",
	"Autocomplete.Trigger Combobox.Trigger",
	"Autocomplete.Icon Combobox.Icon",
	"Autocomplete.Clear Combobox.Clear",
	"Autocomplete.List Combobox.List",
	"Autocomplete.Status Combobox.Status",
	"Autocomplete.Portal Combobox.Portal",
	"Autocomplete.Backdrop Combobox.Backdrop",
	"Autocomplete.Positioner Combobox.Positioner",
	"Autocomplete.Popup Combobox.Popup",
	"Autocomplete.Arrow Combobox.Arrow",
	"Autocomplete.Group Combobox.Group",
	"Autocomplete.GroupLabel Combobox.GroupLabel",
	"Autocomplete.Item Combobox.Item",
	"Autocomplete.Row Combobox.Row",
	"Autocomplete.Collection Combobox.Collection",
	"Autocomplete.Empty Combobox.Empty",
	"Autocomplete.Separator Combobox.Separator",
	"Autocomplete.useFilteredItems Combobox.useFilteredItems",
	"Autocomplete.useFilter Select.useFilter",
	"ContextMenu.Item Menu.Item",
	"ContextMenu.Positioner Menu.Positioner",
	"ContextMenu.Separator Separator",
	"OTPField.Separator Separator",
];

/** Parts of the same name a component has its own of. */
const APART = [
	"AlertDialog.Root Dialog.Root",
	"Autocomplete.Root Combobox.Root",
	"Autocomplete.Value Combobox.Value",
	"Autocomplete.useFilter Combobox.useFilter",
];

const entries = import.meta.glob<Record<string, unknown>>("../src/components/*/index.ts");
const words = (text = "") => text.split(" ").filter(Boolean);
/** The export at a dotted path from the package entry: `Popover.Trigger`. */
const exported = (path: string) =>
	path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown>)[key], library);
const kebab = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

describe("the package entry", () => {
	// The entry holds the components the package has so far; the list grows with each one.
	it("exports the component namespaces and the public utilities at runtime", () => {
		expect(Object.keys(library).sort()).toEqual([
			"Accordion",
			"AccordionHeaderDataAttributes",
			"AccordionItemDataAttributes",
			"AccordionPanelCssVariables",
			"AccordionPanelDataAttributes",
			"AccordionRootDataAttributes",
			"AccordionTriggerDataAttributes",
			"AlertDialog",
			"AlertDialogBackdropDataAttributes",
			"AlertDialogCloseDataAttributes",
			"AlertDialogPopupCssVariables",
			"AlertDialogPopupDataAttributes",
			"AlertDialogTriggerDataAttributes",
			"AlertDialogViewportDataAttributes",
			"Autocomplete",
			"AutocompleteArrowDataAttributes",
			"AutocompleteBackdropDataAttributes",
			"AutocompleteClearDataAttributes",
			"AutocompleteInputDataAttributes",
			"AutocompleteInputGroupDataAttributes",
			"AutocompleteItemDataAttributes",
			"AutocompletePopupDataAttributes",
			"AutocompletePositionerCssVariables",
			"AutocompletePositionerDataAttributes",
			"AutocompleteSeparatorDataAttributes",
			"AutocompleteTriggerDataAttributes",
			"Avatar",
			"AvatarImageDataAttributes",
			"Button",
			"ButtonDataAttributes",
			"CSPProvider",
			"Checkbox",
			"CheckboxGroup",
			"CheckboxGroupDataAttributes",
			"CheckboxIndicatorDataAttributes",
			"CheckboxRootDataAttributes",
			"Collapsible",
			"CollapsiblePanelCssVariables",
			"CollapsiblePanelDataAttributes",
			"CollapsibleRootDataAttributes",
			"CollapsibleTriggerDataAttributes",
			"Combobox",
			"ComboboxArrowDataAttributes",
			"ComboboxBackdropDataAttributes",
			"ComboboxClearDataAttributes",
			"ComboboxInputDataAttributes",
			"ComboboxInputGroupDataAttributes",
			"ComboboxItemDataAttributes",
			"ComboboxItemIndicatorDataAttributes",
			"ComboboxPopupDataAttributes",
			"ComboboxPositionerCssVariables",
			"ComboboxPositionerDataAttributes",
			"ComboboxSeparatorDataAttributes",
			"ComboboxTriggerDataAttributes",
			"ContextMenu",
			"ContextMenuArrowDataAttributes",
			"ContextMenuBackdropDataAttributes",
			"ContextMenuCheckboxItemDataAttributes",
			"ContextMenuCheckboxItemIndicatorDataAttributes",
			"ContextMenuItemDataAttributes",
			"ContextMenuLinkItemDataAttributes",
			"ContextMenuPopupDataAttributes",
			"ContextMenuPositionerCssVariables",
			"ContextMenuPositionerDataAttributes",
			"ContextMenuRadioGroupDataAttributes",
			"ContextMenuRadioItemDataAttributes",
			"ContextMenuRadioItemIndicatorDataAttributes",
			"ContextMenuSeparatorDataAttributes",
			"ContextMenuSubmenuTriggerDataAttributes",
			"ContextMenuTriggerDataAttributes",
			"Dialog",
			"DialogBackdropDataAttributes",
			"DialogCloseDataAttributes",
			"DialogPopupCssVariables",
			"DialogPopupDataAttributes",
			"DialogTriggerDataAttributes",
			"DialogViewportDataAttributes",
			"DirectionProvider",
			"Drawer",
			"DrawerBackdropCssVariables",
			"DrawerBackdropDataAttributes",
			"DrawerCloseDataAttributes",
			"DrawerPopupCssVariables",
			"DrawerPopupDataAttributes",
			"DrawerSwipeAreaDataAttributes",
			"DrawerTriggerDataAttributes",
			"DrawerViewportCssVariables",
			"DrawerViewportDataAttributes",
			"Field",
			"FieldControlDataAttributes",
			"FieldDescriptionDataAttributes",
			"FieldErrorDataAttributes",
			"FieldItemDataAttributes",
			"FieldLabelDataAttributes",
			"FieldRootDataAttributes",
			"Fieldset",
			"FieldsetLegendDataAttributes",
			"Form",
			"Input",
			"InputDataAttributes",
			"Menu",
			"MenuArrowDataAttributes",
			"MenuBackdropDataAttributes",
			"MenuCheckboxItemDataAttributes",
			"MenuCheckboxItemIndicatorDataAttributes",
			"MenuClearDataAttributes",
			"MenuInputDataAttributes",
			"MenuItemDataAttributes",
			"MenuLinkItemDataAttributes",
			"MenuPopupDataAttributes",
			"MenuPositionerCssVariables",
			"MenuPositionerDataAttributes",
			"MenuRadioGroupDataAttributes",
			"MenuRadioItemDataAttributes",
			"MenuRadioItemIndicatorDataAttributes",
			"MenuSeparatorDataAttributes",
			"MenuSubmenuTriggerDataAttributes",
			"MenuTriggerDataAttributes",
			"MenuViewportCssVariables",
			"MenuViewportDataAttributes",
			"Menubar",
			"MenubarDataAttributes",
			"Meter",
			"NavigationMenu",
			"NavigationMenuArrowDataAttributes",
			"NavigationMenuBackdropDataAttributes",
			"NavigationMenuContentDataAttributes",
			"NavigationMenuIconDataAttributes",
			"NavigationMenuLinkDataAttributes",
			"NavigationMenuPopupCssVariables",
			"NavigationMenuPopupDataAttributes",
			"NavigationMenuPositionerCssVariables",
			"NavigationMenuPositionerDataAttributes",
			"NavigationMenuTriggerDataAttributes",
			"NumberField",
			"NumberFieldDecrementDataAttributes",
			"NumberFieldGroupDataAttributes",
			"NumberFieldIncrementDataAttributes",
			"NumberFieldInputDataAttributes",
			"NumberFieldRootDataAttributes",
			"NumberFieldScrubAreaCursorDataAttributes",
			"NumberFieldScrubAreaDataAttributes",
			"OTPField",
			"OTPFieldInputDataAttributes",
			"OTPFieldRootDataAttributes",
			"OTPFieldSeparatorDataAttributes",
			"PasswordField",
			"PasswordFieldGroupDataAttributes",
			"PasswordFieldInputDataAttributes",
			"PasswordFieldToggleDataAttributes",
			"PasswordFieldToggleIndicatorDataAttributes",
			"Popover",
			"PopoverArrowDataAttributes",
			"PopoverBackdropDataAttributes",
			"PopoverPopupCssVariables",
			"PopoverPopupDataAttributes",
			"PopoverPositionerCssVariables",
			"PopoverPositionerDataAttributes",
			"PopoverTriggerDataAttributes",
			"PopoverViewportCssVariables",
			"PopoverViewportDataAttributes",
			"PreviewCard",
			"PreviewCardArrowDataAttributes",
			"PreviewCardBackdropDataAttributes",
			"PreviewCardPopupDataAttributes",
			"PreviewCardPositionerCssVariables",
			"PreviewCardPositionerDataAttributes",
			"PreviewCardTriggerDataAttributes",
			"PreviewCardViewportCssVariables",
			"PreviewCardViewportDataAttributes",
			"Progress",
			"ProgressIndicatorDataAttributes",
			"ProgressLabelDataAttributes",
			"ProgressRootDataAttributes",
			"ProgressTrackDataAttributes",
			"ProgressValueDataAttributes",
			"Radio",
			"RadioGroup",
			"RadioGroupDataAttributes",
			"RadioIndicatorDataAttributes",
			"RadioRootDataAttributes",
			"ScrollArea",
			"ScrollAreaContentDataAttributes",
			"ScrollAreaRootCssVariables",
			"ScrollAreaRootDataAttributes",
			"ScrollAreaScrollbarCssVariables",
			"ScrollAreaScrollbarDataAttributes",
			"ScrollAreaThumbDataAttributes",
			"ScrollAreaViewportCssVariables",
			"ScrollAreaViewportDataAttributes",
			"Select",
			"SelectArrowDataAttributes",
			"SelectBackdropDataAttributes",
			"SelectClearDataAttributes",
			"SelectIconDataAttributes",
			"SelectInputDataAttributes",
			"SelectItemDataAttributes",
			"SelectItemIndicatorDataAttributes",
			"SelectPopupDataAttributes",
			"SelectPositionerCssVariables",
			"SelectPositionerDataAttributes",
			"SelectScrollDownArrowDataAttributes",
			"SelectScrollUpArrowDataAttributes",
			"SelectSeparatorDataAttributes",
			"SelectTriggerDataAttributes",
			"SelectValueDataAttributes",
			"Separator",
			"SeparatorDataAttributes",
			"Slider",
			"SliderControlDataAttributes",
			"SliderIndicatorDataAttributes",
			"SliderRootDataAttributes",
			"SliderThumbDataAttributes",
			"SliderTrackDataAttributes",
			"SliderValueDataAttributes",
			"Switch",
			"SwitchRootDataAttributes",
			"SwitchThumbDataAttributes",
			"Tabs",
			"TabsIndicatorCssVariables",
			"TabsIndicatorDataAttributes",
			"TabsListDataAttributes",
			"TabsPanelDataAttributes",
			"TabsRootDataAttributes",
			"TabsTabDataAttributes",
			"Toast",
			"ToastActionDataAttributes",
			"ToastArrowDataAttributes",
			"ToastCloseDataAttributes",
			"ToastContentDataAttributes",
			"ToastDescriptionDataAttributes",
			"ToastPositionerCssVariables",
			"ToastPositionerDataAttributes",
			"ToastRootCssVariables",
			"ToastRootDataAttributes",
			"ToastTitleDataAttributes",
			"ToastViewportCssVariables",
			"ToastViewportDataAttributes",
			"Toggle",
			"ToggleDataAttributes",
			"ToggleGroup",
			"ToggleGroupDataAttributes",
			"Toolbar",
			"ToolbarButtonDataAttributes",
			"ToolbarGroupDataAttributes",
			"ToolbarInputDataAttributes",
			"ToolbarLinkDataAttributes",
			"ToolbarRootDataAttributes",
			"ToolbarSeparatorDataAttributes",
			"Tooltip",
			"TooltipArrowDataAttributes",
			"TooltipPopupDataAttributes",
			"TooltipPositionerCssVariables",
			"TooltipPositionerDataAttributes",
			"TooltipTriggerDataAttributes",
			"TooltipViewportCssVariables",
			"TooltipViewportDataAttributes",
			"useDirection",
		]);
	});
});

describe("each component entry", () => {
	it("is in the table", () => {
		const folders = Object.keys(entries).map((path) => path.split("/").at(-2)!);
		expect(folders.sort()).toEqual(Object.keys(ENTRIES).sort());
	});

	it.each(Object.entries(ENTRIES))(
		"%s exports its namespace and styling hooks, the package entry's own",
		async (folder, { namespace, also = [], members, hooks = {} }) => {
			const entry = await entries[`../src/components/${folder}/index.ts`]!();
			expect(Object.keys(entry).sort()).toEqual([namespace, ...also, ...Object.keys(hooks)].sort());
			for (const [name, value] of Object.entries(entry)) {
				expect(value).toBe((library as Record<string, unknown>)[name]);
			}
			expect(Object.keys(entry[namespace] as object).sort()).toEqual(words(members));
			for (const [group, keys] of Object.entries(hooks)) {
				const prefix = group.endsWith("CssVariables") ? "--" : "data-";
				const named = words(keys).map((word) => {
					const [key, name = `${prefix}${kebab(key!)}`] = word.split("=");
					return [key, name];
				});
				expect({ [group]: { ...(entry[group] as object) } }).toEqual({
					[group]: Object.fromEntries(named),
				});
			}
		},
	);
});

describe("shared parts", () => {
	it.each(SHARED)("%s", (pair) => {
		const [part, from] = pair.split(" ");
		expect(exported(part!)).toBe(exported(from!));
	});

	it.each(APART)("%s apart", (pair) => {
		const [part, from] = pair.split(" ");
		expect(exported(part!)).not.toBe(exported(from!));
	});
});

describe("handles", () => {
	const namespaces = Object.values(ENTRIES)
		.filter(({ members }) => words(members).includes("createHandle"))
		.map(({ namespace }) => namespace);

	it.each(namespaces)("%s.createHandle creates a closed handle of its own", (namespace) => {
		const { createHandle, Handle } = exported(namespace) as {
			createHandle: () => { isOpen: boolean };
			Handle: new () => unknown;
		};
		const handle = createHandle();
		expect(handle).toBeInstanceOf(Handle);
		expect(handle.isOpen).toBe(false);
	});
});
