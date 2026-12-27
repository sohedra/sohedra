<!--
  @component
  The Arrow part of every anchored popup: an element its Positioner measures and places against the
  anchor. Renders a `<box>` element. A component's own Arrow file hands over its Positioner's state and
  its public state.
-->
<script lang="ts" generics="State extends object">
	import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part, type PartUserProps, type OpenTUITypes } from "../kernel/index.js";

	interface Props {
		/** The component's Arrow state: its fields differ between components. */
		state: State;
		/** The Positioner the Arrow sits in, which takes the Arrow's element. */
		positioner: Pick<PositionerStore<OpenTUITypes>, "position" | "setArrowElement">;
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { state, positioner, ref = $bindable(null), user }: Props = $props();

	// Along the facing edge where core centres it, and wholly past that edge, whatever its size.
	const place = $derived.by(() => {
		const { arrow, physicalSide } = positioner.position;
		const along = arrow?.x == null ? { top: arrow?.y ?? 0 } : { left: arrow.x };
		return { position: "absolute" as const, ...along, [physicalSide]: "100%" as const };
	});

	function attach(node: OpenTUIElement) {
		positioner.setArrowElement(node);
		return () => positioner.setArrowElement(null);
	}
</script>

<Part bind:ref {state} {@attach attach} {user} after={place} />
