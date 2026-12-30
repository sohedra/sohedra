<script lang="ts" module>
	/** What the app's other code does with the value. */
	export interface NumberPageApi {
		set?: (value: number | null | undefined) => void;
	}
	export type NumberPageProps = {
		api?: NumberPageApi;
		/** Whether the field is on the page. */
		isShown?: boolean;
		/** Whether the app keeps the value itself and doesn't store what it is told. */
		isRefused?: boolean;
	} & AppNumberFieldProps;
</script>

<script lang="ts">
	import { keepPage } from "../../../../src/index.js";
	import AppNumberField, { type AppNumberFieldProps } from "./app-number-field.svelte";

	let { api = {}, isShown = true, isRefused = false, value, ...number }: NumberPageProps = $props();

	const given = $derived(value);
	let own = $derived(given);
	$effect(() => {
		api.set = (next) => (own = next);
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#if isShown}
		{#if isRefused}
			<AppNumberField bind:value={() => own, () => {}} {...number} />
		{:else}
			<AppNumberField bind:value={own} {...number} />
		{/if}
	{/if}
	<text data-testid="value">{own === undefined ? "unset" : own === null ? "none" : own}</text>
</scroll-view>
