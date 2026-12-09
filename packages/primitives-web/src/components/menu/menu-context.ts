// Menu's contexts: defined here, on the web, and typed for the web. Core never reads a context.
// The contexts Menu shares with other popups (the popup tree and its nodes, the portal) are the
// popup and portal jobs'.

import { type ClaimSlot, defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type {
	MenuCheckedItemView,
	MenuFilterProviderPort,
	MenuParent,
	MenuRadioGroupView,
	MenuRootView,
} from "@sohedra/primitives-core/menu";

import type { WebTypes } from "../../foundation/kernel/index.js";
import type { MenuFilterSubmenuPort } from "./menu-filter-submenu.svelte.js";

/** The menu a part sits in: Menu.Root sets its store. */
export const MenuRootContext = defineContext<MenuRootView<WebTypes>>("Menu.Root");

/** The Positioner, as Menu.Popup, Menu.Arrow and Menu.Viewport read it. */
export type MenuPositionerView = Pick<
	PositionerStore<WebTypes>,
	"state" | "popupState" | "arrowState" | "side" | "arrowElement" | "position" | "setArrowElement"
>;

/** The Positioner a part sits in: Menu.Positioner sets its measured state. */
export const MenuPositionerContext = defineContext<MenuPositionerView>("Menu.Positioner");

/** The Portal, as Menu.Positioner reads it. */
export type MenuPortalView = Pick<PopupPortalStore<WebTypes>, "keepMounted">;

/** The Portal a part sits in: Menu.Portal sets its store. */
export const MenuPortalContext = defineContext<MenuPortalView>("Menu.Portal");

/**
 * The parent the next Menu.Root takes: Menu.SubmenuRoot sets its menu, ContextMenu.Root its
 * context menu. Menu.Root reads it and clears it for its descendants.
 */
export const MenuParentContext = defineContext<MenuParent<WebTypes> | null>("Menu.SubmenuRoot");

/** The Menu.FilterProvider directly around a Root: the Root reads it and clears it. */
export const MenuFilterProviderContext = defineContext<MenuFilterProviderPort<WebTypes> | null>(
	"Menu.FilterProvider",
);

/**
 * The filterable submenu a trigger or popup belongs to: Menu.Root sets its keys and return focus,
 * or `null` for any other menu.
 */
export const MenuFilterSubmenuContext = defineContext<MenuFilterSubmenuPort | null>(
	"Menu.SubmenuRoot",
);

/** The group a label sits in: Menu.Group sets the slot of the label it is labelled by. */
export const MenuGroupContext = defineContext<ClaimSlot<string>>("Menu.Group");

/** The Menu.RadioGroup a radio item sits in. */
export const MenuRadioGroupContext = defineContext<MenuRadioGroupView<WebTypes>>("Menu.RadioGroup");

/** The Menu.CheckboxItem an indicator sits in. */
export const MenuCheckboxItemContext = defineContext<MenuCheckedItemView>("Menu.CheckboxItem");

/** The Menu.RadioItem an indicator sits in. */
export const MenuRadioItemContext = defineContext<MenuCheckedItemView>("Menu.RadioItem");

/**
 * The group an item of a filterable menu sits in, Menu.Group or Menu.RadioGroup: the group hides
 * once the query keeps none of its items.
 */
export const MenuFilterGroupContext = defineContext<object>("Menu.Group");
