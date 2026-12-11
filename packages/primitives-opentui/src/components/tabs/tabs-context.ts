// Tabs' contexts, typed for the terminal. Core never reads a context. Tabs.Root sets the root's,
// which the list and the panels read; Tabs.List sets the list's, which its tabs read.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { TabsListStore, TabsStore } from "@sohedra/primitives-core/tabs";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The tabs the parts below belong to. */
export const TabsRootContext = defineContext<TabsStore<OpenTUITypes>>("Tabs.Root");

/** The tab list the tabs below sit in. */
export const TabsListContext = defineContext<TabsListStore<OpenTUITypes>>("Tabs.List");
