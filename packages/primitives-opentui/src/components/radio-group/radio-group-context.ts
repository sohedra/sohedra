// RadioGroup's context: defined here, and typed for the terminal. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { RadioGroupView } from "@sohedra/primitives-core/radio-group";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/**
 * The group a radio sits in: RadioGroup sets its store, as the view its radios read whatever its
 * value type; a radio outside reads `null`.
 */
export const RadioGroupContext = defineContext<RadioGroupView<OpenTUITypes>>("RadioGroup");
