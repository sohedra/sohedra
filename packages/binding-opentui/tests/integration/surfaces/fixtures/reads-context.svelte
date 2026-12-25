<script lang="ts">
	import { getContext } from "svelte";

	const value = getContext<string | undefined>("value") ?? "missing";
</script>

<text>{value}</text>
