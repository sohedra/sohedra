// Dialog's contexts: defined here, and typed for the terminal. Core never reads a context.
// Dialog.Root and AlertDialog.Root set the Root's; every popup Root reads the popup
// job's dialog context, which they set too.

import type { DialogStore } from "@sohedra/primitives-core/dialog";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The dialog a part sits in: Dialog.Root (or AlertDialog.Root) sets its store. */
export const DialogRootContext = defineContext<DialogStore<unknown, OpenTUITypes>>("Dialog.Root");

/**
 * The Portal a part sits in: Dialog.Portal sets its store, which says whether it keeps the popup
 * mounted.
 */
export const DialogPortalContext = defineContext<PopupPortalStore<OpenTUITypes>>("Dialog.Portal");
