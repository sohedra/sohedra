<!--
  @component
  The Backdrop part of every popup: it covers the screen beneath the popup. Renders a `<view>` element. A
  component's own Backdrop file hands over its state and whether the popup is mounted.
-->
<script lang="ts" generics="State extends object">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		coverSize,
		Part,
		type PartUserProps,
		type Props as ElementProps,
		type StateAttributesMapping,
	} from "../kernel/index.js";

	interface Props {
		state: State;
		attrs: StateAttributesMapping<State>;
		/** Whether the popup is mounted: the backdrop is hidden while it isn't. */
		mounted: boolean;
		/** Whether the popup still waits to be placed: the two show in the same frame. */
		waiting?: boolean | undefined;
		/** The backdrop's own props, such as an attachment that hands its element to the store. */
		own?: ElementProps | undefined;
		/** The CSS variables of a component's own, such as a drawer's swipe. */
		variables?: string | undefined;
		ref?: LynxElement | null | undefined;
		user: PartUserProps<State>;
	}

	// 1. Props
	let {
		state,
		attrs,
		mounted,
		waiting = false,
		own,
		variables = "",
		ref = $bindable(null),
		user,
	}: Props = $props();

	// 4. Own wiring
	// It covers the screen from the layer's origin.
	const cover = `position: absolute; pointer-events: auto; left: 0; top: 0; ${coverSize()}`;
	const after = $derived({
		// Not let through, unlike its layer's view: a tap outside the popup lands here.
		"event-through": false,
		// Not `visibility: hidden`, which would let a tap through to the page until then.
		style: waiting ? "opacity: 0" : undefined,
	});
</script>

<Part
	bind:ref
	{state}
	{attrs}
	style={`${cover}; ${variables}`}
	{...own}
	{user}
	{after}
	hidden={!mounted}
/>
