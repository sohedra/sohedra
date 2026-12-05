<!--
  The Slider demo (`defaultValue` 20, every other prop) directly in a Fieldset.Root, with no Field
  around it.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	import SliderDemo from "./slider-demo.svelte";

	let { disabled = false, ...rest }: { disabled?: boolean } & Partial<SliderRootProps> = $props();
</script>

<Fieldset.Root {disabled}>
	<SliderDemo defaultValue={20} {...rest} />
</Fieldset.Root>
