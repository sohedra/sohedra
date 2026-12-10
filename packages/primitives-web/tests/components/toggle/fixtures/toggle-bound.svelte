<!-- A Toggle with `bind:pressed`, the bound value shown beside it. -->
<script lang="ts">
	import { Toggle } from "#lib/components/toggle/index.js";

	let { pressed = $bindable() }: { pressed?: boolean | undefined } = $props();
</script>

<Toggle bind:pressed>Bold</Toggle>
<output>{String(pressed)}</output>
