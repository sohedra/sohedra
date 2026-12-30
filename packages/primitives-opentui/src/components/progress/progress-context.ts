// Progress's context: defined here, and typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { ProgressStore } from "@sohedra/primitives-core/progress";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The progress bar a part sits in: Progress.Root sets its store. */
export const ProgressRootContext = defineContext<ProgressStore<OpenTUITypes>>("Progress.Root");
