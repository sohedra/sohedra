<script lang="ts">
	import { Toast } from "../../../../src/index.js";
	import type { Place } from "./toast-anchored.svelte";

	let { own }: { own: Place } = $props();

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Positioner {...own} {toast} id="place">
		{#snippet children({ state })}
			<Toast.Root {toast}><Toast.Title id="copied" /></Toast.Root>
			<text id="side" position="absolute" left={-10}>{state.side}</text>
			<Toast.Arrow position="absolute" left={-1}>
				{#snippet children({ state: at })}
					<text id="arrow">{at.side === "bottom" ? "^" : "v"}</text>
				{/snippet}
			</Toast.Arrow>
		{/snippet}
	</Toast.Positioner>
{/each}
