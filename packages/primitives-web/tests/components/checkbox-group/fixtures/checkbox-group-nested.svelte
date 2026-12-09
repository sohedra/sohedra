<!--
  A bound CheckboxGroup "x", "nested", "y" around a nested bound group "n1", "n2": the nested
  group's parent stands for the outer value "nested" and forces the outer parent's `indeterminate`.
  The demo renders one group.
-->
<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";

	const NESTED = ["n1", "n2"];
	const SIZED = "display: inline-block; width: 16px; height: 16px";

	let outerValue = $state<string[]>([]);
	let nestedValue = $state<string[]>([]);
</script>

<CheckboxGroup
	bind:value={outerValue}
	allValues={["x", "nested", "y"]}
	onValueChange={(value) => {
		if (value.includes("nested")) {
			nestedValue = [...NESTED];
		} else if (nestedValue.length === NESTED.length) {
			nestedValue = [];
		}
	}}
>
	<CheckboxRoot
		parent
		indeterminate={nestedValue.length > 0 && nestedValue.length !== NESTED.length}
		data-testid="outer-parent"
		style={SIZED}
	/>
	<CheckboxRoot value="x" data-testid="x" style={SIZED} />
	<CheckboxRoot value="y" data-testid="y" style={SIZED} />
	<CheckboxGroup
		bind:value={nestedValue}
		allValues={NESTED}
		onValueChange={(value) => {
			outerValue =
				value.length === NESTED.length
					? Array.from(new Set([...outerValue, "nested"]))
					: outerValue.filter((item) => item !== "nested");
		}}
	>
		<CheckboxRoot parent data-testid="nested-parent" style={SIZED} />
		{#each NESTED as value (value)}
			<CheckboxRoot {value} data-testid={value} style={SIZED} />
		{/each}
	</CheckboxGroup>
</CheckboxGroup>
