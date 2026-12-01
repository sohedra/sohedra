// Tabs' contexts: defined here, on the web, and typed for the web. Core never reads a context.
// Tabs.Root sets the root's, which the list and the panels read; Tabs.List sets the list's, which
// its tabs and its indicator read.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { TabsListStore, TabsStore } from "@sohedra/primitives-core/tabs";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The tabs the parts below belong to. */
export const TabsRootContext = defineContext<TabsStore<WebTypes>>("Tabs.Root");

/** The tab list the tabs and the indicator below sit in. */
export const TabsListContext = defineContext<TabsListStore<WebTypes>>("Tabs.List");
