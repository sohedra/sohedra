<!-- A slider whose only thumb (`thumb`) is disabled on its own. -->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
</script>

<Slider.Root defaultValue={50} data-testid="root">
	<Slider.Control>
		<Slider.Thumb disabled data-testid="thumb" />
	</Slider.Control>
</Slider.Root>
