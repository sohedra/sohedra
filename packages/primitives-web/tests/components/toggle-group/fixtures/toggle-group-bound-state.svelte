<!--
	A multiple ToggleGroup bound to a user's `$state` array (unset at first unless `initial` is
	given), with toggles "a", "b" and "c"; a button pushes "b" onto the bound array in place.
-->
<script lang="ts">
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";

	let { initial }: { initial?: string[] } = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	export function getValue() {
		return value;
	}
</script>

<ToggleGroup multiple bind:value>
	{#each ["a", "b", "c"] as item (item)}
		<Toggle value={item}>Toggle {item}</Toggle>
	{/each}
</ToggleGroup>
<button type="button" onclick={() => value!.push("b")}>push b</button>
