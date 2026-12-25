<!-- A switch whose thumb reads its state, with the props a test sets and each change it logs. -->
<script lang="ts">
	import type { SwitchRootChangeEventDetails } from "../../../../src/index.js";
	import { Switch } from "../../../../src/index.js";

	let {
		checked = $bindable(),
		changes = [],
		disabled,
		cancel = false,
	}: {
		checked?: boolean;
		changes?: { checked: boolean; details: SwitchRootChangeEventDetails }[];
		disabled?: boolean;
		cancel?: boolean;
	} = $props();
</script>

<Switch.Root
	data-testid="switch"
	bind:checked
	{disabled}
	onCheckedChange={(next, details) => {
		changes.push({ checked: next, details });
		if (cancel) details.cancel();
	}}
>
	<Switch.Thumb data-testid="thumb">
		{#snippet children({ state })}
			<text>{state.checked ? "on" : "off"}</text>
		{/snippet}
	</Switch.Thumb>
</Switch.Root>
