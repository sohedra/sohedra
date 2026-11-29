<!--
  The Dialog.Root test fixtures in one component: `variant` picks
  ContainedTriggerDialog, DetachedTriggerDialog or MultipleDetachedTriggersDialog. JSX children
  become snippets (`popupChildren`, `portalChildren`); `open` is bindable. The Root's actions are
  the component's `close()` and `unmount()`.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type {
		DialogPopupProps,
		DialogPortalProps,
		DialogRootActions,
		DialogRootProps,
		DialogTriggerProps,
	} from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	export type TestDialogVariant = "contained" | "detached" | "multiple";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		triggerChildren = "Open",
		portalProps = {},
		popupProps = {},
		popupChildren,
		portalChildren,
		omitTrigger = false,
		includeBackdrop = false,
	}: {
		variant?: TestDialogVariant;
		open?: boolean;
		rootProps?: Partial<DialogRootProps>;
		triggerProps?: Partial<DialogTriggerProps>;
		triggerChildren?: string;
		portalProps?: Partial<DialogPortalProps>;
		popupProps?: Partial<DialogPopupProps> & Record<string, unknown>;
		popupChildren?: Snippet;
		portalChildren?: Snippet;
		omitTrigger?: boolean;
		includeBackdrop?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "contained" ? undefined : Dialog.createHandle();

	let root: DialogRootActions | undefined = $state();

	/** The Root's `close` action. */
	export function close(): void {
		root?.close();
	}

	/** The Root's `unmount` action. */
	export function unmount(): void {
		root?.unmount();
	}
</script>

{#snippet trigger()}
	<Dialog.Trigger data-testid="trigger" {...triggerProps} {handle}>{triggerChildren}</Dialog.Trigger
	>
{/snippet}

{#if variant !== "contained"}
	{@render trigger()}
	{#if variant === "multiple"}
		<Dialog.Trigger data-testid="trigger-2" {handle}>Open another</Dialog.Trigger>
	{/if}
{/if}
<Dialog.Root bind:this={root} bind:open {handle} {...rootProps}>
	{#if variant === "contained" && !omitTrigger}{@render trigger()}{/if}
	<Dialog.Portal {...portalProps}>
		{#if portalChildren}
			{@render portalChildren()}
		{:else}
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
		{/if}
	</Dialog.Portal>
</Dialog.Root>
