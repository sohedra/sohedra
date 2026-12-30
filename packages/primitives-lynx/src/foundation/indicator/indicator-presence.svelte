<!--
  @component
  An indicator's element, which animates out before it unmounts.
-->
<script lang="ts" generics="State extends object">
	import type { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { Part, type PartUserProps, type StateAttributesMapping } from "../kernel/index.js";
	import { usePresenceExit } from "../presence/index.js";

	interface Props {
		/** The indicator's store, which the member's part built. */
		indicator: IndicatorStore;
		/** The member's state for the indicator. */
		state: State;
		attrs: StateAttributesMapping<State>;
		/** Whether the element stays mounted while the indicator doesn't show. */
		keepMounted: boolean;
		ref?: LynxElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { indicator, state, attrs, keepMounted, ref = $bindable(null), user }: Props = $props();

	// A part's store never changes while it is mounted.
	const exit = usePresenceExit(untrack(() => indicator).presence);
</script>

{#if keepMounted || indicator.mounted}
	<!-- The control around it says its state itself. -->
	<Part bind:ref {state} {attrs} accessibility-element={false} {...exit.props} {user} />
{/if}
