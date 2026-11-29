<!--
  A right-to-left page as an app renders it: a `dir="rtl"` block with a DirectionProvider around a
  labelled radio group, which the arrow keys move through right to left.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";
</script>

<div dir="rtl">
	<DirectionProvider direction="rtl">
		<div id="size-label">Size</div>
		<RadioGroup aria-labelledby="size-label" defaultValue="small">
			{#each ["small", "large"] as size (size)}
				<label>
					<Radio.Root value={size}><Radio.Indicator /></Radio.Root>
					{size}
				</label>
			{/each}
		</RadioGroup>
	</DirectionProvider>
</div>
