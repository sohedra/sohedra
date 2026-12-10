// ToggleGroup's context: defined here, on the web, and typed for the web. Core never reads a
// context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ToggleGroupView } from "@sohedra/primitives-core/toggle";

import type { WebTypes } from "../../foundation/kernel/index.js";

/**
 * The group a toggle sits in: ToggleGroup sets its store, as the view its toggles read whatever
 * its value type; a toggle outside reads `null`.
 */
export const ToggleGroupContext = defineContext<ToggleGroupView<WebTypes>>("ToggleGroup");
