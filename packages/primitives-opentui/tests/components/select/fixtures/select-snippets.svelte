<script lang="ts">
	import { Select, type SelectRootProps } from "../../../../src/index.js";

	let {
		value,
		root = {},
	}: { log?: string[]; value?: unknown; root?: SelectRootProps<unknown, boolean> } = $props();
</script>

{#snippet bold()}<b>Bold</b><span>!</span>{/snippet}
{#snippet light()}<i>Light</i><span>~</span>{/snippet}
{#snippet placeholder()}
	<span fg="gray">Pick a <b>weight</b></span>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root
		{value}
		items={[
			{ value: "bold", label: bold },
			{ value: "light", label: light },
		]}
		{...root}
	>
		<Select.Trigger id="trigger"><Select.Value {placeholder} /></Select.Trigger>
	</Select.Root>
</box>
