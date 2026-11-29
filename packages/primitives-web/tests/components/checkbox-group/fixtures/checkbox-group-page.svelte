<!--
  A checkbox group with a parent checkbox as a page renders it: named by a heading ("Fruits"), a
  parent checkbox ("All fruits") and one checkbox per fruit, each in a wrapping label.
-->
<script lang="ts">
	import { CheckboxGroup } from "#lib/components/checkbox-group/index.js";
	import { Checkbox } from "#lib/components/checkbox/index.js";

	let { value = [], disabled = false }: { value?: string[]; disabled?: boolean } = $props();

	const fruits = ["apple", "banana", "cherry"];
</script>

<div id="fruits-label">Fruits</div>
<CheckboxGroup aria-labelledby="fruits-label" defaultValue={value} allValues={fruits} {disabled}>
	<label>
		<Checkbox.Root parent><Checkbox.Indicator /></Checkbox.Root>
		All fruits
	</label>
	{#each fruits as fruit (fruit)}
		<label>
			<Checkbox.Root value={fruit}><Checkbox.Indicator /></Checkbox.Root>
			{fruit}
		</label>
	{/each}
</CheckboxGroup>
