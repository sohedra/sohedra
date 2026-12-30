<script lang="ts" module>
	export interface PageApi extends AppSelectApi {
		save?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Button, DirectionProvider, Input, keepPage, keepScroll } from "../../../../src/index.js";
	import AppSelect, { type AppSelectApi, type AppSelectProps } from "./app-select.svelte";

	let {
		log = [],
		api = {},
		direction = "ltr",
		hasNote = false,
		...select
	}: AppSelectProps & {
		api?: PageApi;
		direction?: "ltr" | "rtl";
		/** Whether the page has a text field beside the select. */
		hasNote?: boolean;
	} = $props();

	let save: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.save = save;
	});
</script>

<DirectionProvider {direction}>
	<scroll-view
		data-testid="page"
		class="page"
		scroll-orientation="vertical"
		onlayoutchange={keepPage}
		onscroll={keepScroll}
	>
		<AppSelect {log} {api} {...select} />
		<Button class="save" data-testid="save" bind:ref={save} ontap={() => void log.push("save")}
			><text>Save</text></Button
		>
		{#if hasNote}<Input data-testid="note" />{/if}
	</scroll-view>
</DirectionProvider>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
			padding: 24px;
		}
		.save {
			height: 48px;
			margin-top: 24px;
			border-radius: 12px;
			background-color: #1f2933;
		}
	}
</style>
