<!--
  @component
  The Arrow part of every anchored popup: an element its Positioner measures and places against the
  anchor. Renders a `<view>` element. A component's own Arrow file hands over its Positioner's state and
  its public state.
-->
<script lang="ts" module>
	import type { PhysicalSide } from "@sohedra/primitives-core/foundation/position";

	/** The popup's edge that faces the anchor, for each side it is placed on. */
	const FACING_EDGE: Record<PhysicalSide, PhysicalSide> = {
		top: "bottom",
		bottom: "top",
		left: "right",
		right: "left",
	};
</script>

<script lang="ts" generics="State extends object">
	import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		keepUntransformedLayout,
		Part,
		type PartUserProps,
		type StateAttributesMapping,
		type LynxTypes,
	} from "../kernel/index.js";

	interface Props {
		/** The component's Arrow state: its fields differ between components. */
		state: State;
		attrs: StateAttributesMapping<State>;
		/** The Positioner the Arrow sits in, which takes the Arrow's element. */
		positioner: Pick<PositionerStore<LynxTypes>, "position" | "setArrowElement">;
		ref?: LynxElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { state, attrs, positioner, ref = $bindable(null), user }: Props = $props();

	// The arrow sits along the edge that faces the anchor, half past it.
	const place = $derived.by(() => {
		const { arrow, physicalSide } = positioner.position;
		if (!arrow) return "position: absolute";
		const along = arrow.x == null ? `top: ${arrow.y ?? 0}px` : `left: ${arrow.x}px`;
		return `position: absolute; ${along}; ${FACING_EDGE[physicalSide]}: -6px`;
	});

	function attach(node: LynxElement) {
		positioner.setArrowElement(node);
		return () => positioner.setArrowElement(null);
	}
</script>

<Part
	bind:ref
	{state}
	{attrs}
	style={place}
	onlayoutchange={keepUntransformedLayout}
	{@attach attach}
	{user}
/>
