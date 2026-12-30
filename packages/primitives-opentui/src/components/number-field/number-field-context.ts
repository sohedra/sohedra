// NumberField's context: defined here, and typed for the terminal. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { NumberFieldStore } from "@sohedra/primitives-core/number-field";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The number field a part sits in: NumberField.Root sets its store. */
export const NumberFieldRootContext =
	defineContext<NumberFieldStore<OpenTUITypes>>("NumberField.Root");
