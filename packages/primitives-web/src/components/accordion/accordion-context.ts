// Accordion's contexts: defined here, on the web, and typed for the web. Core never reads a
// context. An item also sets Collapsible's context for its collapsible.

import type { AccordionItemStore, AccordionStore } from "@sohedra/primitives-core/accordion";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The accordion a part sits in: Accordion.Root sets its store. */
export const AccordionRootContext = defineContext<AccordionStore<WebTypes>>("Accordion.Root");

/** The item a part sits in: Accordion.Item sets its store. */
export const AccordionItemContext = defineContext<AccordionItemStore<WebTypes>>("Accordion.Item");
