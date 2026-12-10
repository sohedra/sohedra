<!--
  A handle-backed Root (initially open with `defaultOpen`) whose descendant runs `run` in an
  effect on mount; it renders the payload when `showPayload`.
-->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	import PopupRunEffect from "../../../conformance/fixtures/conformance-run-effect.svelte";

	let {
		handle,
		run,
		defaultOpen = false,
		showPayload = false,
	}: {
		handle: DialogHandle<number>;
		run: () => void;
		defaultOpen?: boolean;
		showPayload?: boolean;
	} = $props();
</script>

<Dialog.Root {handle} {defaultOpen}>
	{#snippet children({ payload })}
		{#if showPayload}<span data-testid="payload">{payload ?? "No payload"}</span>{/if}
		<PopupRunEffect {run} />
	{/snippet}
</Dialog.Root>
