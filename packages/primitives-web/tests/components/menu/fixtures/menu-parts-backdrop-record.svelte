<!--
  The MenuBackdrop "does not start an entry phase" tree: an initially open menu (`open` or
  `defaultOpen`) whose Backdrop reports every state it renders with. Nothing changes the
  controlled `open` in the test, so it is passed without `bind:`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuBackdropState } from "#lib/components/menu/menu-types.js";

	import PartsStateRecorder from "./menu-parts-state-recorder.svelte";

	let {
		controlled,
		onState,
	}: { controlled: boolean; onState: (state: MenuBackdropState) => void } = $props();
</script>

<Menu.Root open={controlled ? true : undefined} defaultOpen={!controlled}>
	<Menu.Backdrop>
		{#snippet render({ props, state })}
			<div {...props}><PartsStateRecorder {state} {onState} /></div>
		{/snippet}
	</Menu.Backdrop>
</Menu.Root>
