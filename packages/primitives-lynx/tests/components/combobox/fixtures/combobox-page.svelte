<script lang="ts" module>
	export interface PageApi extends AppComboboxApi {
		save?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Button, DirectionProvider, keepPage, keepScroll } from "../../../../src/index.js";
	import AppCombobox, { type AppComboboxApi, type AppComboboxProps } from "./app-combobox.svelte";

	let {
		log = [],
		api = {},
		direction = "ltr",
		...combobox
	}: AppComboboxProps & { api?: PageApi; direction?: "ltr" | "rtl" } = $props();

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
		<AppCombobox {log} {api} {...combobox} />
		<Button class="save" data-testid="save" bind:ref={save} ontap={() => void log.push("save")}
			><text>Save</text></Button
		>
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
		}
	}
</style>
