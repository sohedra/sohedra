<!--
  The `App` in "does not dismiss previous modal dialog when clicking new modal dialog" and
  "dismisses non-nested dialogs one by one": three sibling TestDialogs, the second and third
  opened from a button in the previous one (D5: `bind:open` stands for `open` + `onOpenChange`).
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import TestDialog from "./dialog-variants.svelte";

	type TestDialogProps = ComponentProps<typeof TestDialog>;

	let { variant = "contained" }: { variant?: TestDialogProps["variant"] } = $props();

	let openNested = $state(false);
	let openNested2 = $state(false);
</script>

{#snippet level1()}
	<button onclick={() => (openNested = true)}>Open nested 1</button>
{/snippet}
{#snippet level2()}
	<button onclick={() => (openNested2 = true)}>Open nested 2</button>
{/snippet}
{#snippet level3()}Final nested{/snippet}

<div>
	<TestDialog
		{variant}
		triggerChildren="Open base"
		popupProps={{ "data-testid": "level-1" }}
		popupChildren={level1}
	/>
	<TestDialog
		{variant}
		bind:open={openNested}
		popupProps={{ "data-testid": "level-2" }}
		popupChildren={level2}
	/>
	<TestDialog
		{variant}
		bind:open={openNested2}
		popupProps={{ "data-testid": "level-3" }}
		popupChildren={level3}
	/>
</div>
