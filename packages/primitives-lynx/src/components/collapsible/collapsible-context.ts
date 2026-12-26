// Collapsible's context: defined here, and typed for Lynx. Core never reads a
// context. An Accordion item sets it for its own collapsible too.

import type { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The collapsible a part sits in: Collapsible.Root sets its store. */
export const CollapsibleRootContext =
	defineContext<CollapsibleStore<LynxTypes>>("Collapsible.Root");
