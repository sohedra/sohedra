// Radio's context: defined here, on the web, and typed for the web. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { RadioStore } from "@sohedra/primitives-core/radio";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The radio a part sits in: Radio.Root sets its store. */
export const RadioRootContext = defineContext<RadioStore<WebTypes>>("Radio.Root");
