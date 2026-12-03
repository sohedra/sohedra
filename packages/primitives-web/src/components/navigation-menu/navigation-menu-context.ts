// NavigationMenu's contexts: defined here, on the web, and typed for the web. Core never reads a
// context. The popup tree and node contexts are the popup job's.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type { NavigationMenuStore } from "@sohedra/primitives-core/navigation-menu";

import type { Props, WebTypes } from "../../foundation/kernel/index.js";

/** The navigation menu a part sits in: NavigationMenu.Root sets its store. */
export const NavigationMenuRootContext =
	defineContext<NavigationMenuStore<unknown, WebTypes>>("NavigationMenu.Root");

/** The item a part sits in: NavigationMenu.Item sets its value (or a generated one). */
export const NavigationMenuItemContext = defineContext<{ readonly value: unknown }>(
	"NavigationMenu.Item",
);

/** The Positioner a part sits in: NavigationMenu.Positioner sets its measured state. */
export const NavigationMenuPositionerContext = defineContext<PositionerStore<WebTypes>>(
	"NavigationMenu.Positioner",
);

/** The Portal a part sits in: NavigationMenu.Portal sets its store (`keepMounted`). */
export const NavigationMenuPortalContext =
	defineContext<PopupPortalStore<WebTypes>>("NavigationMenu.Portal");

/** The focus guards around the popup's place in the tab order, which move focus between them. */
export interface NavigationMenuGuards {
	beforeInside: HTMLElement | null;
	afterInside: HTMLElement | null;
	beforeOutside: HTMLElement | null;
	afterOutside: HTMLElement | null;
}

/** The Root's focus guards: NavigationMenu.Root sets them; the triggers and the Viewport fill them. */
export const NavigationMenuGuardsContext =
	defineContext<NavigationMenuGuards>("NavigationMenu.Root");

/** The popup's pending return to its automatic size, shared by the triggers that resize it. */
export interface NavigationMenuSizeReset {
	controller: AbortController | null;
	owner: unknown;
}

/** The Root's size reset: NavigationMenu.Root sets it; the triggers share it. */
export const NavigationMenuSizeResetContext =
	defineContext<NavigationMenuSizeReset>("NavigationMenu.Root");

/** The List's dismissal props for its triggers, while a trigger owns the open popup. */
export const NavigationMenuDismissContext = defineContext<{ readonly props: Props | undefined }>(
	"NavigationMenu.List",
);
