import { POSITIONER_DEFAULTS } from "@sohedra/primitives-core/foundation/position";

/** Core's defaults keep pixels free beside the screen's edge and the arrow: a cell is far wider. */
export const TERMINAL_DEFAULTS = { ...POSITIONER_DEFAULTS, collisionPadding: 0, arrowPadding: 0 };
