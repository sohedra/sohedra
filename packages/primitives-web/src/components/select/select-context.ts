// Select's contexts: defined here, on the web, and typed for the web. Core never reads a context.
// The contexts Select shares with other popups (the popup tree and its nodes, the portal) are the
// popup and portal jobs'.

import type { ClaimedValue } from "@sohedra/primitives-core/foundation/kernel";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { SelectItemStore, SelectStore } from "@sohedra/primitives-core/select";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The select a part sits in: Select.Root sets its store. */
export const SelectRootContext = defineContext<SelectStore<WebTypes>>("Select.Root");

/** The Positioner a part sits in: Select.Positioner sets its measured state. */
export const SelectPositionerContext =
	defineContext<PositionerStore<WebTypes>>("Select.Positioner");

/** The item a part sits in: Select.Item sets its store. */
export const SelectItemContext = defineContext<SelectItemStore<WebTypes>>("Select.Item");

/** The group a label sits in: Select.Group sets the id of the label it is labelled by. */
export const SelectGroupContext = defineContext<ClaimedValue<string>>("Select.Group");

/** What Select.Popup gives Select.List: the scroll handling of item-aligned placement. */
export interface SelectPopupView {
	/** The list scrolled. */
	handleScroll(scroller: HTMLElement): void;
}

/** The Popup a part sits in: Select.Popup sets its scroll handling. */
export const SelectPopupContext = defineContext<SelectPopupView>("Select.Popup");
