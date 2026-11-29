<!--
  The Dialog.Root test trees around TestDialog: popup children by name (`popupContent`),
  an optional `<div data-testid="outside">` around it, optional buttons before or after it, and the
  Root's actions forwarded.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Dialog } from "#lib/components/dialog/index.js";

	import RootDynamicLabels from "./dialog-dynamic-labels.svelte";
	import RootOpenChangeSpy from "./dialog-open-change-spy.svelte";
	import TestDialog from "./dialog-variants.svelte";

	type TestDialogProps = ComponentProps<typeof TestDialog>;

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		omitTrigger = false,
		includeBackdrop = false,
		popupContent = "default",
		onInternalOpenChange = () => {},
		outsideWrapper = false,
		outsideButton = false,
		leadingOutsideButton = false,
	}: {
		variant?: TestDialogProps["variant"];
		open?: boolean;
		rootProps?: TestDialogProps["rootProps"];
		triggerProps?: TestDialogProps["triggerProps"];
		portalProps?: TestDialogProps["portalProps"];
		popupProps?: TestDialogProps["popupProps"];
		omitTrigger?: boolean;
		includeBackdrop?: boolean;
		/** `default` keeps TestDialog's content and Close. */
		popupContent?: "default" | "title-description" | "dynamic-labels" | "spy";
		onInternalOpenChange?: (details: { open: boolean; reason: string | null | undefined }) => void;
		outsideWrapper?: boolean;
		outsideButton?: boolean;
		/** A `<button data-testid="outside">` before the dialog. */
		leadingOutsideButton?: boolean;
	} = $props();

	let dialog: { close(): void; unmount(): void } | undefined = $state();

	/** The Root's `close` action. */
	export function close(): void {
		dialog?.close();
	}
</script>

{#snippet popupChildren()}
	{#if popupContent === "title-description"}
		<Dialog.Title>title text</Dialog.Title>
		<Dialog.Description>description text</Dialog.Description>
	{:else if popupContent === "dynamic-labels"}
		<RootDynamicLabels />
	{:else if popupContent === "spy"}
		<RootOpenChangeSpy onOpenChange={onInternalOpenChange} />
		<p>Dialog content</p>
		<Dialog.Close>Close</Dialog.Close>
	{/if}
{/snippet}

{#snippet dialogTree()}
	<TestDialog
		bind:this={dialog}
		bind:open
		{variant}
		{rootProps}
		{triggerProps}
		{portalProps}
		{popupProps}
		{omitTrigger}
		{includeBackdrop}
		popupChildren={popupContent === "default" ? undefined : popupChildren}
	/>
{/snippet}

{#if outsideWrapper}
	<div data-testid="outside">{@render dialogTree()}</div>
{:else}
	<div>
		{#if leadingOutsideButton}<button data-testid="outside">Outside</button>{/if}
		{@render dialogTree()}
		{#if outsideButton}<button>Outside</button>{/if}
	</div>
{/if}
