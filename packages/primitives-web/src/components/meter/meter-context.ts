// Meter's context: defined here, on the web, and typed for the web. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { MeterStore } from "@sohedra/primitives-core/meter";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The meter a part sits in: Meter.Root sets its store. */
export const MeterRootContext = defineContext<MeterStore<WebTypes>>("Meter.Root");
