// Slider's context: defined here, on the web, and typed for the web. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { SliderStore } from "@sohedra/primitives-core/slider";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The slider a part sits in: Slider.Root sets its store. */
export const SliderRootContext = defineContext<SliderStore<WebTypes>>("Slider.Root");
