<!--
  Places a Radio.Indicator within a Radio.Root outside a group, checked when its props say so: a
  radio outside a group is checked only when its value is `""`.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let { children, partProps }: { children: Snippet; partProps: Record<string, unknown> } = $props();
</script>

<RadioRoot value={partProps.checked === true ? "" : "off"}>
	{@render children()}
</RadioRoot>
