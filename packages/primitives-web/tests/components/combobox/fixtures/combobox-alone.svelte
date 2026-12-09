<!-- A combobox with only its input, its root's props through `rootProps`, optionally inside a Field.Root: what the hidden input suites render. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		rootProps = {},
		inField = false,
	}: { rootProps?: Record<string, unknown>; inField?: boolean } = $props();
</script>

{#if inField}
	<Field.Root
		><Combobox.Root {...rootProps}><Combobox.Input data-testid="input" /></Combobox.Root
		></Field.Root
	>
{:else}
	<Combobox.Root {...rootProps}><Combobox.Input data-testid="input" /></Combobox.Root>
{/if}
