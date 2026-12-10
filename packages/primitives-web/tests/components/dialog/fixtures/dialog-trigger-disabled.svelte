<!--
  The Dialog.Trigger `disabled` trees: a non-modal dialog with a disabled trigger (a
  `<span>` with `nativeButton={false}` when `custom`), sized for a real pointer, and a popup
  holding a title.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { custom = false }: { custom?: boolean } = $props();
</script>

<Dialog.Root modal={false}>
	{#if custom}
		<Dialog.Trigger disabled nativeButton={false}>
			{#snippet render({ props })}<span
					{...props}
					style="display: inline-block; width: 80px; height: 32px"
				></span>{/snippet}
		</Dialog.Trigger>
	{:else}
		<Dialog.Trigger disabled style="width: 80px; height: 32px" />
	{/if}
	<Dialog.Portal>
		<Dialog.Backdrop />
		<Dialog.Popup>
			<Dialog.Title>title text</Dialog.Title>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
