<!-- An anchor button that adds a toast positioned against itself, and the Viewport listing it. -->
<script lang="ts">
	import { Toast, type ToastManagerPositionerProps } from "#lib/components/toast/index.js";

	import PartAnchoredList from "./toast-anchored-list.svelte";

	let {
		id,
		positionerProps = {},
		arrow = false,
	}: { id?: string; positionerProps?: ToastManagerPositionerProps; arrow?: boolean } = $props();

	let anchor: HTMLButtonElement | null = $state(null);
	const { add } = Toast.useToastManager();
</script>

<button
	type="button"
	bind:this={anchor}
	style="position: absolute; top: 200px; left: 100px; width: 80px; height: 20px"
	onclick={() => add({ id, title: "title", positionerProps: { anchor, ...positionerProps } })}
>
	anchor
</button>
<Toast.Viewport>
	<PartAnchoredList {arrow} />
</Toast.Viewport>
