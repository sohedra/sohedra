<!--
  @component
  An indicator's element, which unmounts once it doesn't show.
-->
<script lang="ts" generics="State extends object">
	import type { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { Part, type PartUserProps } from "../kernel/index.js";
	import { usePresenceExit } from "../presence/index.js";

	interface Props {
		/** The indicator's store, which the member's part built. */
		indicator: IndicatorStore;
		/** The member's state for the indicator. */
		state: State;
		/** Whether the element stays mounted while the indicator doesn't show. */
		keepMounted: boolean;
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { indicator, state, keepMounted, ref = $bindable(null), user }: Props = $props();

	// A part's store never changes while it is mounted.
	usePresenceExit(untrack(() => indicator).presence);
</script>

{#if keepMounted || indicator.mounted}
	<Part bind:ref {state} {user} />
{/if}
