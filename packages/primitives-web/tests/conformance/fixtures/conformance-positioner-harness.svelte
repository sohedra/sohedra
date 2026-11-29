<!--
  The positioner suite's harness: renders a member's fixture with the props `toProps` maps from the
  harness's `open`, inside a text direction (`direction`) and a wrapper with a `style` when given.
  `setOpen` sets `open`.
-->
<script lang="ts">
	import type { Component } from "svelte";

	import { DirectionContext, DirectionStore } from "#lib/foundation/kernel/kernel-direction.js";

	let {
		demo: Demo,
		toProps,
		open: initialOpen = true,
		direction,
		style,
	}: {
		// oxlint-disable-next-line typescript/no-explicit-any -- each positioner's fixture has its own props
		demo: Component<any>;
		toProps: (open: boolean) => Record<string, unknown>;
		open?: boolean;
		direction?: "ltr" | "rtl";
		style?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(initialOpen);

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
	<div {style}><Demo {...toProps(open)} /></div>
{:else}
	<Demo {...toProps(open)} />
{/if}
