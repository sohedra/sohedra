<!--
  Initially open non-modal Dialogs for the dismiss cases. `nested`: an `outer` dialog holding an
  `inner` one, so the outer one isn't topmost and its Escape dismissal is off (Dialog passes
  `escapeKey: isTopmost`). `backdrop`: one `floating` dialog with a Dialog.Backdrop, whose outside
  press is `intentional` for every pointer type.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { variant }: { variant: "nested" | "backdrop" } = $props();
</script>

{#if variant === "nested"}
	<Dialog.Root defaultOpen modal={false}>
		<Dialog.Trigger>outer trigger</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="outer">
				<Dialog.Root defaultOpen modal={false}>
					<Dialog.Trigger>inner trigger</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup data-testid="inner">inner</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	<Dialog.Root defaultOpen modal={false}>
		<Dialog.Trigger>trigger</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup data-testid="floating">dialog</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
