// Toolbar's contexts: defined here, on the web, and typed for the web. Core never reads a context.
// Toolbar.Root sets the root's, which its parts, ToggleGroup and the popups in it read;
// Toolbar.Group sets the group's, which Toolbar.Button, Toolbar.Input and ToggleGroup read.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ToolbarGroupStore, ToolbarStore } from "@sohedra/primitives-core/toolbar";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The toolbar the parts below belong to. */
export const ToolbarRootContext = defineContext<ToolbarStore<WebTypes>>("Toolbar.Root");

/** The toolbar group the items below sit in, if any. */
export const ToolbarGroupContext = defineContext<ToolbarGroupStore<WebTypes>>("Toolbar.Group");
