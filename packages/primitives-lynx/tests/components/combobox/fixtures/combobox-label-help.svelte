<script lang="ts">
	import { Button, keepPage } from "../../../../src/index.js";
	import AppCombobox from "./app-combobox.svelte";

	let asked = $state(0);
</script>

{#snippet label()}
	<text>City</text>
	<Button data-testid="help" ontap={() => (asked += 1)}><text>Asked {asked} times</text></Button>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<AppCombobox {label} />
</scroll-view>
