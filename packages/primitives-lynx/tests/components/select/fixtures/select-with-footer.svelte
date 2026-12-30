<script lang="ts">
	import { Button } from "../../../../src/index.js";
	import type { AppSelectProps } from "./app-select.svelte";
	import SelectPage from "./select-page.svelte";

	let props: AppSelectProps = $props();
</script>

<SelectPage {...props}>
	{#snippet footer()}
		<Button class="add" data-testid="add"><text>Add a color</text></Button>
	{/snippet}
</SelectPage>

<style>
	:global {
		.add {
			height: 44px;
			border-top: 1px solid #e4e7eb;
		}
	}
</style>
