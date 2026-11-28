<!--
  A Popover with an iframe beside it (`frame: "outside"`) or inside its popup (`"inside"`), whose
  document holds one button, which the demo cannot do: it has no iframe. `crossOrigin` sandboxes
  the frame, which gives it an opaque origin instead of the page's.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let {
		frame = "outside",
		crossOrigin = false,
		onOpenChange,
	}: {
		frame?: "outside" | "inside";
		crossOrigin?: boolean;
		onOpenChange?: (open: boolean, reason: string) => void;
	} = $props();

	const html = "<button>In frame</button>";
</script>

{#snippet iframe()}
	<iframe title="Frame" srcdoc={html} sandbox={crossOrigin ? "" : undefined}></iframe>
{/snippet}

<Popover.Root onOpenChange={(open, details) => onOpenChange?.(open, details.reason)}>
	<Popover.Trigger>Toggle</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popup">
				<button type="button">Inside</button>
				{#if frame === "inside"}{@render iframe()}{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
{#if frame === "outside"}{@render iframe()}{/if}
