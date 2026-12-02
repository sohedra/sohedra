<!--
  An edge-aligned 100px slider inside a hidden container, and a `show` button that reveals it: the
  demo is never hidden. One thumb (`data-testid="thumb"`) for a number, else `start-thumb` and
  `end-thumb`.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let { defaultValue }: { defaultValue: number | number[] } = $props();

	let visible = $state(false);
</script>

<button type="button" onclick={() => (visible = true)}>show</button>
<div style:display={visible ? "block" : "none"}>
	<Slider.Root {defaultValue} thumbAlignment="edge" style="width: 100px">
		<Slider.Control data-testid="control" style="position: relative; width: 100%; height: 10px">
			<Slider.Track style="position: relative; width: 100%; height: 10px">
				<Slider.Indicator data-testid="indicator" />
				{#if Array.isArray(defaultValue)}
					<Slider.Thumb data-testid="start-thumb" style="width: 10px; height: 10px" />
					<Slider.Thumb data-testid="end-thumb" style="width: 10px; height: 10px" />
				{:else}
					<Slider.Thumb data-testid="thumb" style="width: 10px; height: 10px" />
				{/if}
			</Slider.Track>
		</Slider.Control>
	</Slider.Root>
</div>
