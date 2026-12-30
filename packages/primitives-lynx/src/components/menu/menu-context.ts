// Menu's contexts: defined here, and typed for Lynx. Core never reads a context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type {
	MenuCheckedItemView,
	MenuFilterProviderView,
	MenuParent,
	MenuRadioGroupView,
	MenuRootView,
} from "@sohedra/primitives-core/menu";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The menu a part sits in: Menu.Root sets its store. */
export const MenuRootContext = defineContext<MenuRootView<LynxTypes>>("Menu.Root");

/** The Positioner a part sits in: Menu.Positioner sets its measured state. */
export const MenuPositionerContext = defineContext<PositionerStore<LynxTypes>>("Menu.Positioner");

/** The Portal a part sits in: Menu.Portal sets its store. */
export const MenuPortalContext = defineContext<PopupPortalStore<LynxTypes>>("Menu.Portal");

/**
 * The parent the next Menu.Root takes: Menu.SubmenuRoot sets its menu, ContextMenu.Root its context
 * menu. Menu.Root reads it and clears it for its descendants.
 */
export const MenuParentContext = defineContext<MenuParent<LynxTypes> | null>("Menu.SubmenuRoot");

/** The Menu.RadioGroup a radio item sits in. */
export const MenuRadioGroupContext =
	defineContext<MenuRadioGroupView<LynxTypes>>("Menu.RadioGroup");

/** The Menu.CheckboxItem an indicator sits in. */
export const MenuCheckboxItemContext = defineContext<MenuCheckedItemView>("Menu.CheckboxItem");

/** The Menu.RadioItem an indicator sits in. */
export const MenuRadioItemContext = defineContext<MenuCheckedItemView>("Menu.RadioItem");

/**
 * The Menu.FilterProvider directly around a Root: the provider sets its props and query binding, and the
 * Root it wraps takes them and sets `null`, so a submenu inside stays plain.
 */
export const MenuFilterProviderContext = defineContext<MenuFilterProviderView<LynxTypes> | null>(
	"Menu.FilterProvider",
	{ fallback: null },
);

/** The group an item sits in, which hides once a filter leaves none of its items. */
export const MenuFilterGroupContext = defineContext<object>("Menu.Group");
