<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Select } from "../../../../src/index.js";

	let {
		isShown = true,
		ignoresProps = false,
		onAttach,
	}: {
		log?: string[];
		isShown?: boolean;
		/** Gives Select.Value a render snippet that leaves its props out. */
		ignoresProps?: boolean;
		onAttach?: (element: OpenTUIElement) => void;
	} = $props();

	let ref: OpenTUIElement | null = $state.raw(null);
	export const boundRef = () => ref;
</script>

{#snippet bare()}<text>Any size</text>{/snippet}

<Select.Root>
	<Select.Trigger>
		{#if isShown}
			<Select.Value
				id="value"
				marginLeft={3}
				bind:ref
				placeholder="Pick a size"
				render={ignoresProps ? bare : undefined}
				{@attach onAttach}
			/>
		{/if}
	</Select.Trigger>
</Select.Root>
