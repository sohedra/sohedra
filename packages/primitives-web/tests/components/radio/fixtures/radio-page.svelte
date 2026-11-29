<!--
  Radios as a page renders them, with indicators, in a group named "Size": "small" and "medium" in
  wrapping labels, "large" (disabled) by a label's `for`. Each radio gets the props passed.
-->
<script lang="ts">
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";

	let { value, readOnly, required }: { value?: string; readOnly?: boolean; required?: boolean } =
		$props();
</script>

<div id="size-label">Size</div>
<RadioGroup aria-labelledby="size-label" defaultValue={value}>
	<label>
		<Radio.Root value="small" {readOnly} {required}><Radio.Indicator /></Radio.Root>
		small
	</label>
	<label>
		<Radio.Root value="medium" {readOnly} {required}><Radio.Indicator /></Radio.Root>
		medium
	</label>
	<label for="large">large</label>
	<Radio.Root id="large" value="large" disabled {readOnly} {required}>
		<Radio.Indicator />
	</Radio.Root>
</RadioGroup>
