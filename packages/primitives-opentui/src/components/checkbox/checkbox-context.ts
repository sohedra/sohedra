// Checkbox's context: defined here, and typed for the terminal. Core never reads a context.

import type { CheckboxStore } from "@sohedra/primitives-core/checkbox";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The checkbox a part sits in: Checkbox.Root sets its store. */
export const CheckboxRootContext = defineContext<CheckboxStore<OpenTUITypes>>("Checkbox.Root");
