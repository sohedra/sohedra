// RadioGroup's context: defined here, on the web, and typed for the web. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { RadioGroupStore } from "@sohedra/primitives-core/radio-group";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The group a radio sits in: RadioGroup sets its store; a radio outside reads `null`. */
export const RadioGroupContext = defineContext<RadioGroupStore<WebTypes>>("RadioGroup");
