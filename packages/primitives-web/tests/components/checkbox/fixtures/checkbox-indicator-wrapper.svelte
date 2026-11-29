<!-- Places a Checkbox.Indicator within a Checkbox.Root that is checked when its props say so. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<CheckboxRoot checked={partProps.checked === true}>
	{@render children()}
</CheckboxRoot>
