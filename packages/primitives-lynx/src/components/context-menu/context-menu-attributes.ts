// ContextMenu's styling hooks: its trigger's own, and Menu's under ContextMenu's names.
export {
	MenuArrowClasses as ContextMenuArrowClasses,
	MenuBackdropClasses as ContextMenuBackdropClasses,
	MenuCheckboxItemClasses as ContextMenuCheckboxItemClasses,
	MenuCheckboxItemIndicatorClasses as ContextMenuCheckboxItemIndicatorClasses,
	MenuItemClasses as ContextMenuItemClasses,
	MenuPopupClasses as ContextMenuPopupClasses,
	MenuPositionerCssVariables as ContextMenuPositionerCssVariables,
	MenuPositionerClasses as ContextMenuPositionerClasses,
	MenuRadioGroupClasses as ContextMenuRadioGroupClasses,
	MenuRadioItemClasses as ContextMenuRadioItemClasses,
	MenuRadioItemIndicatorClasses as ContextMenuRadioItemIndicatorClasses,
	MenuSubmenuTriggerClasses as ContextMenuSubmenuTriggerClasses,
} from "../menu/menu-attributes.js";

/** ContextMenu.Trigger's classes. */
export const ContextMenuTriggerClasses = {
	/** Present when the corresponding context menu is open. */
	popupOpen: "ui-popup-open",
	/** Present when the trigger is pressed. */
	pressed: "ui-pressed",
} as const;
