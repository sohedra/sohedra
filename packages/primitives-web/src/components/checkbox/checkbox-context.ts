// Checkbox's context: defined here, on the web, and typed for the web. Core never reads a context.

import type { CheckboxStore } from "@sohedra/primitives-core/checkbox";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The checkbox a part sits in: Checkbox.Root sets its store. */
export const CheckboxRootContext = defineContext<CheckboxStore<WebTypes>>("Checkbox.Root");
