// Tabs' contexts, typed for Lynx. Core never reads a context. Tabs.Root sets the root's, which the
// list and the panels read; Tabs.List sets the list's, which its tabs read.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { TabsListStore, TabsStore } from "@sohedra/primitives-core/tabs";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The tabs the parts below belong to. */
export const TabsRootContext = defineContext<TabsStore<LynxTypes>>("Tabs.Root");

/** The tab list the tabs below sit in. */
export const TabsListContext = defineContext<TabsListStore<LynxTypes>>("Tabs.List");
