<!--
  A radio group as a page renders it: three radios ("small", "medium", and "large", disabled),
  each in its own Field.Item and Field.Label, in an optionally invalid Field, the group named by
  a heading ("Size") through aria-labelledby.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";

	let {
		value,
		disabled = false,
		readOnly = false,
		required = false,
		invalid = false,
	}: {
		value?: string;
		disabled?: boolean;
		readOnly?: boolean;
		required?: boolean;
		invalid?: boolean;
	} = $props();
</script>

<Field.Root {invalid}>
	<div id="size-label">Size</div>
	<RadioGroup aria-labelledby="size-label" defaultValue={value} {disabled} {readOnly} {required}>
		{#each ["small", "medium", "large"] as size (size)}
			<Field.Item>
				<Field.Label>
					<Radio.Root value={size} disabled={size === "large"}><Radio.Indicator /></Radio.Root>
					{size}
				</Field.Label>
			</Field.Item>
		{/each}
	</RadioGroup>
	<Field.Error match>Pick a size.</Field.Error>
</Field.Root>
