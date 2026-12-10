<!--
  A disabled Fieldset.Root rendered as a Slider.Root (`defaultValue` 50), with a Control
  (`data-testid="slider-control"`), Track and Thumb: the demo renders its Root as itself.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import { Slider } from "#lib/components/slider/index.js";
</script>

<Fieldset.Root disabled>
	{#snippet render({ props, children })}
		<!-- The fieldset's props, `disabled` among them, on the slider's element. -->
		<Slider.Root {...props} defaultValue={50}>{@render children?.()}</Slider.Root>
	{/snippet}
	<Slider.Control data-testid="slider-control">
		<Slider.Track>
			<Slider.Thumb />
		</Slider.Track>
	</Slider.Control>
</Fieldset.Root>
