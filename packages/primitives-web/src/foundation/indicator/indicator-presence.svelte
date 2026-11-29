<!--
  The part of every indicator that animates out before it unmounts (Select.ItemIndicator, then
  Checkbox's and Radio's): renders a `<span>` while shown, or always with `keepMounted`, until
  its exit animations finish. The member's own part builds the store and gives its state.
-->
<script lang="ts" generics="State extends object">
	import type { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import { untrack } from "svelte";

	import { Part, type PartUserProps, type StateAttributesMapping } from "../kernel/index.js";
	import { attachPresenceExit } from "../presence/index.js";

	interface Props {
		/** The indicator's store, which the member's part built. */
		indicator: IndicatorStore;
		/** The member's state for the indicator. */
		state: State;
		attrs: StateAttributesMapping<State>;
		/** Whether the element stays in the document while the indicator doesn't show. */
		keepMounted: boolean;
		ref?: HTMLSpanElement | null | undefined;
		user: PartUserProps<State>;
	}

	let { indicator, state, attrs, keepMounted, ref = $bindable(null), user }: Props = $props();

	// A part's store never changes while it is mounted.
	const attachExit = attachPresenceExit(untrack(() => indicator).presence);
</script>

<!-- The user's `children`, else a check mark. An indicator that hides without `keepMounted` leaves at once. -->
{#snippet content({ state: current }: { state: State })}{#if user.children}{@render user.children({
			state: current,
		})}{:else}✔️{/if}{/snippet}

{#if keepMounted || indicator.shown}
	<Part
		tag="span"
		bind:ref
		{state}
		{attrs}
		aria-hidden="true"
		{@attach attachExit}
		{user}
		body={content}
	/>
{/if}
