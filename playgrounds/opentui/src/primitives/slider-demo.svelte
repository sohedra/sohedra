<script lang="ts">
	import { Slider } from "@sohedra/primitives-opentui/slider";

	import { showFocus } from "../show-focus.js";

	let price = $state([20, 70]);
</script>

<Slider.Root bind:value={price} step={5} width={31}>
	<box flexDirection="row" justifyContent="space-between">
		<Slider.Label><text>Price</text></Slider.Label>
		<Slider.Value />
	</box>
	<Slider.Control>
		<Slider.Track height={1} backgroundColor="#404040">
			<Slider.Indicator backgroundColor="#a3a3a3" />
			{#each price, index (index)}
				<Slider.Thumb width={1} height={1} zIndex={1} {@attach showFocus}>
					{#snippet children({ state })}
						<text fg={state.dragging ? "#38bdf8" : "#ffffff"}>┃</text>
					{/snippet}
				</Slider.Thumb>
			{/each}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
