<!--
  A link trigger that wraps across lines in a 140px wrapper, which the demo's one-line trigger
  can't: `spacers`, `css` and `controlled` ("buttons" or "focus") set up the cases around it.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type {
		PreviewCardPopupProps,
		PreviewCardPositionerProps,
		PreviewCardRootChangeEventDetails,
		PreviewCardRootProps,
		PreviewCardTriggerProps,
	} from "#lib/components/preview-card/preview-card-types.js";

	const TEXT = "This is a long text that will wrap across multiple lines in the trigger element";

	let {
		wrapperStyle = "width: 140px",
		spacers = false,
		css,
		controlled,
		root = {},
		trigger = {},
		keepMounted = false,
		positioner = {},
		popup = {},
	}: {
		wrapperStyle?: string;
		spacers?: boolean;
		css?: string;
		controlled?: "buttons" | "focus";
		root?: Partial<PreviewCardRootProps>;
		trigger?: Partial<PreviewCardTriggerProps>;
		keepMounted?: boolean;
		positioner?: Partial<PreviewCardPositionerProps>;
		popup?: Partial<PreviewCardPopupProps>;
	} = $props();

	// The local `Test`'s state.
	let open = $state(false);
	let triggerId: string | null = $state(null);

	function onOpenChange(nextOpen: boolean, eventDetails: PreviewCardRootChangeEventDetails) {
		if (controlled === "focus" && eventDetails.reason !== "trigger-focus") {
			eventDetails.cancel();
			return;
		}
		triggerId = eventDetails.trigger?.id ?? null;
	}

	/** The `<style>` element with `css`, which the attachment adds and removes. */
	function styleSheet(text: string | undefined): Attachment<HTMLElement> {
		return (node) => {
			if (!text) {
				return;
			}
			const style = document.createElement("style");
			style.textContent = text;
			node.prepend(style);
			return () => style.remove();
		};
	}

	// Multiline triggers take the pointer coordinates the tests dispatch only: the real cursor
	// can't hover another line.
	const triggerStyle = "display: inline; line-height: 20px";
</script>

{#snippet card()}
	{#snippet content()}
		<PreviewCard.Trigger delay={0} data-testid="trigger" style={triggerStyle} {...trigger}>
			{TEXT}
		</PreviewCard.Trigger>
		<PreviewCard.Portal {keepMounted}>
			<PreviewCard.Positioner data-testid="positioner" side="bottom" sideOffset={5} {...positioner}>
				<PreviewCard.Popup style="width: 80px; height: 40px" {...popup}>
					Preview Content
				</PreviewCard.Popup>
			</PreviewCard.Positioner>
		</PreviewCard.Portal>
	{/snippet}
	{#if controlled}
		<PreviewCard.Root bind:open {triggerId} {onOpenChange}>{@render content()}</PreviewCard.Root>
	{:else}
		<PreviewCard.Root {...root}>{@render content()}</PreviewCard.Root>
	{/if}
{/snippet}

<div {@attach styleSheet(css)}>
	{#if spacers}<div style="height: 1200px"></div>{/if}
	<div style={wrapperStyle}>
		{@render card()}
		{#if controlled === "buttons"}
			<button
				type="button"
				onclick={() => {
					triggerId = "trigger";
					open = true;
				}}
			>
				Open
			</button>
			<button type="button" onclick={() => (open = false)}>Close</button>
		{/if}
	</div>
	{#if spacers}<div style="height: 1200px"></div>{/if}
</div>
