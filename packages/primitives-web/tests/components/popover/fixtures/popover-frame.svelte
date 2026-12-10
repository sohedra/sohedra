<!--
  A Popover with an iframe beside it (`frame: "outside"`) or inside its popup (`"inside"`), holding
  one button. `crossOrigin` sandboxes the frame (an opaque origin). With `focusFrame`, an effect of
  the page focuses the frame, and `onFrameFocused` counts each time it does.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let {
		frame = "outside",
		crossOrigin = false,
		onOpenChange,
		focusFrame = false,
		onFrameFocused,
	}: {
		frame?: "outside" | "inside";
		crossOrigin?: boolean;
		onOpenChange?: (open: boolean, reason: string) => void;
		focusFrame?: boolean;
		onFrameFocused?: () => void;
	} = $props();

	const html = "<button>In frame</button>";
	let frameElement: HTMLIFrameElement | undefined = $state();

	// The page's own effect moves focus to the frame, which blurs the window inside the effect.
	$effect(() => {
		if (focusFrame && frameElement) {
			frameElement.focus();
			onFrameFocused?.();
		}
	});
</script>

{#snippet iframe()}
	<iframe
		bind:this={frameElement}
		title="Frame"
		srcdoc={html}
		sandbox={crossOrigin ? "" : undefined}
	></iframe>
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
