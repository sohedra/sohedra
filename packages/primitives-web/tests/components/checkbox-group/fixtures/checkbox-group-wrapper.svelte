<!--
  A copy-paste style wrapper around CheckboxGroup, as an app writes one: `mode` spreads its rest
  props, spreads a new object each update, or binds its own `value` too.
-->
<script lang="ts">
	import type { CheckboxGroupProps } from "#lib/components/checkbox-group/checkbox-group-types.js";
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";

	let {
		mode,
		value = $bindable(),
		...rest
	}: { mode: "rest" | "fresh-spread" | "bound" } & CheckboxGroupProps = $props();
</script>

{#if mode === "bound"}
	<CheckboxGroup bind:value {...rest} />
{:else if mode === "fresh-spread"}
	<CheckboxGroup {...{ ...rest }} />
{:else}
	<CheckboxGroup {...rest} />
{/if}
