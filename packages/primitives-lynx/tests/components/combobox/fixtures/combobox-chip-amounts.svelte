<script lang="ts">
	import { keepPage, NumberField } from "../../../../src/index.js";
	import AppCombobox from "./app-combobox.svelte";
</script>

{#snippet inChip(city: unknown)}
	<NumberField.Root defaultValue={5}>
		<NumberField.Input data-testid={`nights in ${String(city)}`} />
	</NumberField.Root>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<AppCombobox multiple defaultValue={["Ankara", "Berlin"]} {inChip} />
</scroll-view>
