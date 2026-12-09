// ContextMenu's styling hooks: its trigger's own, and Menu's under ContextMenu's names.
export {
	MenuArrowDataAttributes as ContextMenuArrowDataAttributes,
	MenuBackdropDataAttributes as ContextMenuBackdropDataAttributes,
	MenuCheckboxItemDataAttributes as ContextMenuCheckboxItemDataAttributes,
	MenuCheckboxItemIndicatorDataAttributes as ContextMenuCheckboxItemIndicatorDataAttributes,
	MenuItemDataAttributes as ContextMenuItemDataAttributes,
	MenuLinkItemDataAttributes as ContextMenuLinkItemDataAttributes,
	MenuPopupDataAttributes as ContextMenuPopupDataAttributes,
	MenuPositionerCssVariables as ContextMenuPositionerCssVariables,
	MenuPositionerDataAttributes as ContextMenuPositionerDataAttributes,
	MenuRadioGroupDataAttributes as ContextMenuRadioGroupDataAttributes,
	MenuRadioItemDataAttributes as ContextMenuRadioItemDataAttributes,
	MenuRadioItemIndicatorDataAttributes as ContextMenuRadioItemIndicatorDataAttributes,
	MenuSeparatorDataAttributes as ContextMenuSeparatorDataAttributes,
	MenuSubmenuTriggerDataAttributes as ContextMenuSubmenuTriggerDataAttributes,
} from "../menu/menu-attributes.js";

/** ContextMenu.Trigger's data attributes. */
export const ContextMenuTriggerDataAttributes = {
	/** Present when the corresponding context menu is open. */
	popupOpen: "data-popup-open",
	/** Present when the trigger is pressed. */
	pressed: "data-pressed",
} as const;
