// Slider's context: defined here, and typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { SliderStore } from "@sohedra/primitives-core/slider";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The slider a part sits in: Slider.Root sets its store. */
export const SliderRootContext = defineContext<SliderStore<OpenTUITypes>>("Slider.Root");
