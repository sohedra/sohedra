// Switch's context, typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { SwitchStore } from "@sohedra/primitives-core/switch";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The switch a part sits in: Switch.Root sets its store. */
export const SwitchRootContext = defineContext<SwitchStore<OpenTUITypes>>("Switch.Root");
