import type { LynxNode } from "@sohedra/lynx/elements";
import type { Align, PhysicalSide } from "@sohedra/primitives-core/foundation/position";

/** What one placement is given. */
export interface PlacementRequest {
	readonly anchor: LynxNode;
	readonly floating: LynxNode;
	readonly arrow: LynxNode | null;
	readonly side: PhysicalSide;
	readonly align: Align;
}
