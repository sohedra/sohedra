<!--
  The positioner suite's harness: a member's fixture with the props `toProps` maps from its `open`
  and `viewport`, in a text `direction` and a styled wrapper when given; `setOpen` sets `open`, and
  `viewportToggle` adds a button after the fixture that toggles `viewport`.
-->
<script lang="ts">
	import type { Component } from "svelte";

	import { DirectionContext, DirectionStore } from "#lib/foundation/kernel/kernel-direction.js";

	let {
		demo: Demo,
		toProps,
		open: initialOpen = true,
		viewport: initialViewport = false,
		viewportToggle = false,
		direction,
		style,
	}: {
		// oxlint-disable-next-line typescript/no-explicit-any -- each positioner's fixture has its own props
		demo: Component<any>;
		toProps: (open: boolean, viewport: boolean) => Record<string, unknown>;
		open?: boolean;
		viewport?: boolean;
		viewportToggle?: boolean;
		direction?: "ltr" | "rtl";
		style?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(initialOpen);
	// svelte-ignore state_referenced_locally
	let viewport = $state(initialViewport);

	// svelte-ignore state_referenced_locally
	if (direction) {
		DirectionContext.set(new DirectionStore(() => direction ?? "ltr"));
	}

	/** Opens or closes the popup. */
	export function setOpen(value: boolean): void {
		open = value;
	}
</script>

{#if style !== undefined}
	<div {style}><Demo {...toProps(open, viewport)} /></div>
{:else}
	<Demo {...toProps(open, viewport)} />
{/if}
{#if viewportToggle}
	<button type="button" onclick={() => (viewport = !viewport)}>Toggle Viewport</button>
{/if}
