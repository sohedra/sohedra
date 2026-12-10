// NumberField's contexts: defined here, on the web, and typed for the web. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	NumberFieldScrubAreaStore,
	NumberFieldStore,
} from "@sohedra/primitives-core/number-field";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The number field a part sits in: NumberField.Root sets its store. */
export const NumberFieldRootContext = defineContext<NumberFieldStore<WebTypes>>("NumberField.Root");

/** The scrub area a ScrubAreaCursor sits in: NumberField.ScrubArea sets its store. */
export const NumberFieldScrubAreaContext =
	defineContext<NumberFieldScrubAreaStore<WebTypes>>("NumberField.ScrubArea");
