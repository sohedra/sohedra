<!--
  The Dialog.Root test fixtures in one component: `variant` picks ContainedTriggerDialog,
  DetachedTriggerDialog or MultipleDetachedTriggersDialog. JSX children become snippets
  (`popupChildren`); `open` is bindable.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type {
		DialogPopupProps,
		DialogPortalProps,
		DialogRootProps,
		DialogTriggerProps,
	} from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		popupChildren,
		omitTrigger = false,
		includeBackdrop = false,
	}: {
		variant?: "contained" | "detached" | "multiple";
		open?: boolean;
		rootProps?: Partial<DialogRootProps>;
		triggerProps?: Partial<DialogTriggerProps>;
		portalProps?: Partial<DialogPortalProps>;
		popupProps?: Partial<DialogPopupProps>;
		popupChildren?: Snippet;
		omitTrigger?: boolean;
		includeBackdrop?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "contained" ? undefined : Dialog.createHandle();
</script>

{#snippet trigger()}
	<Dialog.Trigger data-testid="trigger" {handle} {...triggerProps}>Open</Dialog.Trigger>
	{#if variant === "multiple"}
		<Dialog.Trigger data-testid="trigger-2" {handle}>Open another</Dialog.Trigger>
	{/if}
{/snippet}

{#if variant !== "contained" && !omitTrigger}{@render trigger()}{/if}
<Dialog.Root bind:open {handle} {...rootProps}>
	{#if variant === "contained" && !omitTrigger}{@render trigger()}{/if}
	<Dialog.Portal {...portalProps}>
		{#if includeBackdrop}
			<Dialog.Backdrop data-testid="backdrop" style="position: fixed; z-index: 10; inset: 0" />
		{/if}
		<Dialog.Popup data-testid="dialog-popup" style="position: fixed; z-index: 10" {...popupProps}>
			{#if popupChildren}
				{@render popupChildren()}
			{:else}
				<p>Dialog content</p>
				<Dialog.Close>Close</Dialog.Close>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
