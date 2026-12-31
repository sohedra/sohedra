<script lang="ts" module>
	export type AppSliderProps = {
		log?: string[];
		/** What it asks for. */
		title?: string;
		/** Whether there is a button beside its name. */
		hasHelp?: boolean;
		/** How many thumbs it has, where that isn't one for each value. */
		thumbs?: number;
		hasOwnValue?: boolean;
		control?: SliderControlProps;
		thumb?: SliderThumbProps;
		/** The props of single thumbs, over those of all. */
		thumbsOwn?: readonly SliderThumbProps[];
	} & SliderRootProps;
</script>

<script lang="ts">
	import {
		Button,
		Slider,
		type SliderControlProps,
		type SliderRootProps,
		type SliderThumbProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		title = "Volume",
		hasHelp = false,
		thumbs,
		hasOwnValue = false,
		control = {},
		thumb = {},
		thumbsOwn = [],
		value = $bindable(),
		defaultValue,
		onValueChange,
		onValueCommitted,
		...root
	}: AppSliderProps = $props();

	const count = $derived(thumbs ?? [value ?? defaultValue ?? 0].flat().length);
</script>

<Slider.Root
	class="slider"
	data-testid="root"
	bind:value
	{defaultValue}
	onValueChange={(next, details) => {
		log.push(`${JSON.stringify(next)} ${details.reason} ${details.activeThumbIndex}`);
		onValueChange?.(next, details);
	}}
	onValueCommitted={(next, details) => {
		log.push(`done ${JSON.stringify(next)} ${details.reason}`);
		onValueCommitted?.(next, details);
	}}
	{...root}
>
	<Slider.Label class="title" data-testid="title">
		<text>{title}</text>{#if hasHelp}
			<Button data-testid="help" ontap={() => void log.push("help")}><text>?</text></Button>
		{/if}
	</Slider.Label>
	{#if hasOwnValue}
		<Slider.Value class="shown" data-testid="shown">
			{#snippet children({ formattedValues, values })}
				{formattedValues.join(" to ")} ({values.length})
			{/snippet}
		</Slider.Value>
	{:else}
		<Slider.Value class="shown" data-testid="shown" />
	{/if}
	<Slider.Control class="control" data-testid="control" {...control}>
		<Slider.Track class="track" data-testid="track">
			<Slider.Indicator class="indicator" data-testid="indicator" />
			{#each { length: count }, index (index)}
				<Slider.Thumb class="thumb" data-testid={`thumb-${index}`} {...thumb} {...thumbsOwn[index]}>
					<view class="knob" data-testid={`knob-${index}`}></view>
				</Slider.Thumb>
			{/each}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>

<style>
	:global {
		.slider {
			width: 200px;
		}
		.slider.ui-disabled {
			opacity: 0.4;
		}
		.control {
			height: 44px;
			justify-content: center;
		}
		.control.ui-orientation-vertical {
			width: 44px;
			height: 200px;
		}
		.track {
			height: 4px;
			border-radius: 2px;
			background-color: #dee2e6;
		}
		.indicator {
			background-color: #1c7ed6;
		}
		.thumb {
			width: 20px;
			height: 20px;
		}
		.knob {
			width: 20px;
			height: 20px;
			border-radius: 10px;
			background-color: white;
			transition: transform 150ms;
		}
		.thumb.ui-dragging .knob {
			transform: scale(1.2);
		}
	}
</style>
