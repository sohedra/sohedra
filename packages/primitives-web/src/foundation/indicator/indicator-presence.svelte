<!--
  The part of every indicator that animates out before it unmounts (Select.ItemIndicator,
  Checkbox.Indicator, Radio.Indicator): renders a `<span>` while its store says it is mounted, or
  always with `keepMounted`. The member's own part builds the store and gives its state.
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
		/**
		 * Whether the indicator repeats a state its item already announces: hidden from assistive
		 * technology, it shows a check mark unless the user gives children.
		 */
		decorative?: boolean | undefined;
		/**
		 * Whether the indicator is hidden from assistive technology and shows only the user's
		 * `children`: an icon in a control that announces the state itself.
		 */
		ariaHidden?: boolean | undefined;
		ref?: HTMLSpanElement | null | undefined;
		user: PartUserProps<State>;
	}

	let {
		indicator,
		state,
		attrs,
		keepMounted,
		decorative = false,
		ariaHidden = false,
		ref = $bindable(null),
		user,
	}: Props = $props();

	// A part's store never changes while it is mounted.
	const attachExit = attachPresenceExit(untrack(() => indicator).presence);
</script>

<!-- A decorative indicator's content: the user's `children`, else a check mark. -->
{#snippet content({ state: current }: { state: State })}
	{#if user.children}
		{@render user.children({
			state: current,
		})}
	{:else}
		✔️
	{/if}
{/snippet}

{#if keepMounted || indicator.mounted}
	<Part
		tag="span"
		bind:ref
		{state}
		{attrs}
		aria-hidden={decorative || ariaHidden ? "true" : undefined}
		{@attach attachExit}
		{user}
		body={decorative ? content : undefined}
	/>
{/if}
