// Collapsible's context: defined here, on the web, and typed for the web. Core never reads a
// context. An Accordion item sets it for its own collapsible too.

import type { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The collapsible a part sits in: Collapsible.Root sets its store. */
export const CollapsibleRootContext = defineContext<CollapsibleStore<WebTypes>>("Collapsible.Root");
