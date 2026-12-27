import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { PortalLayerView } from "./portal-types.js";

/** The layer a part is in: a popup's Portal sets it. */
export const PortalLayerContext = defineContext<PortalLayerView>("Portal layer");
