<script lang="ts">
	import { Slider } from "@sohedra/primitives-lynx/slider";

	let volume = $state(40);
	let price = $state([20, 70]);
	const root = "width: 300px; margin-bottom: 20px";
	const row = "display: flex; flex-direction: row; justify-content: space-between";
	const control = "height: 44px; justify-content: center";
	const track = "height: 6px; border-radius: 3px; background-color: #e5e5e5";
	const indicator = "border-radius: 3px; background-color: #404040";
	const thumb =
		"width: 24px; height: 24px; border-radius: 12px; border: 2px solid #404040; background-color: white";
</script>

{#snippet head(label: string)}
	<view style={row}>
		<Slider.Label><text>{label}</text></Slider.Label>
		<Slider.Value />
	</view>
{/snippet}

<Slider.Root bind:value={volume} thumbAlignment="edge" style={root}>
	{@render head("Volume")}
	<Slider.Control style={control}>
		<Slider.Track style={track}>
			<Slider.Indicator style={indicator} />
			<Slider.Thumb style={thumb} accessibility-label="Volume" />
		</Slider.Track>
	</Slider.Control>
</Slider.Root>

<Slider.Root bind:value={price} step={5} minStepsBetweenValues={2} style={root}>
	{@render head("Price")}
	<Slider.Control style={control}>
		<Slider.Track style={track}>
			<Slider.Indicator style={indicator} />
			{#each price, index (index)}
				<Slider.Thumb
					style={thumb}
					getAriaLabel={(at) => (at === 0 ? "Lowest price" : "Highest price")}
				/>
			{/each}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>

<Slider.Root defaultValue={30} orientation="vertical" style="width: 44px">
	<Slider.Control style="align-items: center">
		<Slider.Track style="width: 6px; height: 160px; border-radius: 3px; background-color: #e5e5e5">
			<Slider.Indicator style={indicator} />
			<Slider.Thumb style={thumb} accessibility-label="Bass" />
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
