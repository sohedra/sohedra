// ToggleGroup's context: defined here, on the web, and typed for the web. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ToggleGroupStore } from "@sohedra/primitives-core/toggle-group";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The group a toggle sits in: ToggleGroup sets its store; a toggle outside reads `null`. */
export const ToggleGroupContext = defineContext<ToggleGroupStore<WebTypes>>("ToggleGroup");
