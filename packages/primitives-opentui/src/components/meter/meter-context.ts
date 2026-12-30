// Meter's context: defined here, and typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { MeterStore } from "@sohedra/primitives-core/meter";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The meter a part sits in: Meter.Root sets its store. */
export const MeterRootContext = defineContext<MeterStore<OpenTUITypes>>("Meter.Root");
