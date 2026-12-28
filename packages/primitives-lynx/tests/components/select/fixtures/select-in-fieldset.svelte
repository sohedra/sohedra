<script lang="ts">
	import { Fieldset, keepPage } from "../../../../src/index.js";
	import AppSelect from "./app-select.svelte";

	let { isOff }: { isOff: boolean } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Fieldset.Root disabled={isOff}><AppSelect /></Fieldset.Root>
</scroll-view>
