<script lang="ts" module>
	export type SliderPageProps = {
		direction?: "ltr" | "rtl";
		isShown?: boolean;
		/** Whether the app keeps the value itself and doesn't store what it is told. */
		isRefused?: boolean;
	} & AppSliderProps;
</script>

<script lang="ts">
	import { DirectionProvider, keepPage } from "../../../../src/index.js";
	import AppSlider, { type AppSliderProps } from "./app-slider.svelte";

	let {
		direction = "ltr",
		isShown = true,
		isRefused = false,
		value,
		...slider
	}: SliderPageProps = $props();

	const given = $derived(value);
	let own = $derived(given);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<DirectionProvider {direction}>
		{#if isShown}
			{#if isRefused}
				<AppSlider bind:value={() => own, () => {}} {...slider} />
			{:else}
				<AppSlider bind:value={own} {...slider} />
			{/if}
		{/if}
	</DirectionProvider>
	<text data-testid="value">{own === undefined ? "unset" : JSON.stringify(own)}</text>
</scroll-view>
