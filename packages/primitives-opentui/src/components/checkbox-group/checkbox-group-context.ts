// CheckboxGroup's context: defined here, and typed for the terminal. Core never reads a
// context.

import type { CheckboxGroupStore } from "@sohedra/primitives-core/checkbox-group";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The group a checkbox sits in: CheckboxGroup sets its store; a checkbox outside reads `null`. */
export const CheckboxGroupContext =
	defineContext<CheckboxGroupStore<OpenTUITypes>>("CheckboxGroup");
