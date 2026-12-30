// Radio's context: defined here, and typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { RadioStore } from "@sohedra/primitives-core/radio";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The radio a part sits in: Radio.Root sets its store. */
export const RadioRootContext = defineContext<RadioStore<OpenTUITypes>>("Radio.Root");
