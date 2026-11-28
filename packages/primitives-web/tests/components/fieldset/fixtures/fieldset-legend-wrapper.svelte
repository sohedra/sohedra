<!-- Places a Fieldset.Legend within a Fieldset.Root that is disabled when the legend's props say so. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import FieldsetRoot from "#lib/components/fieldset/fieldset-root.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<FieldsetRoot disabled={partProps.disabled === true}>
	{@render children()}
</FieldsetRoot>
