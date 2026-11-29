<!--
  The DialogClose trees: a dialog (root props given, trigger "Open" unless `withTrigger` is
  false) whose popup holds a Dialog.Close "Close" with `closeProps`; `renderSpan` renders it as a
  `<span>`, and `keepMounted` keeps the Portal mounted.
-->
<script lang="ts">
	import type {
		DialogCloseProps,
		DialogCloseState,
		DialogRootProps,
	} from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		rootProps = {},
		closeProps = {},
		withTrigger = true,
		renderSpan = false,
		keepMounted = false,
	}: {
		rootProps?: Partial<DialogRootProps>;
		closeProps?: Partial<DialogCloseProps>;
		withTrigger?: boolean;
		renderSpan?: boolean;
		keepMounted?: boolean;
	} = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<DialogCloseState>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

<Dialog.Root {...rootProps}>
	{#if withTrigger}<Dialog.Trigger>Open</Dialog.Trigger>{/if}
	<Dialog.Portal {keepMounted}>
		<Dialog.Popup>
			<Dialog.Close {...closeProps} render={renderSpan ? span : undefined}>Close</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
