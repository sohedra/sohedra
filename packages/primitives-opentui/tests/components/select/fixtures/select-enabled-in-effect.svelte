<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Select } from "../../../../src/index.js";

	let { isLoading = false }: { isLoading?: boolean; log?: string[] } = $props();

	let trigger: OpenTUIElement | null = $state.raw(null);
	$effect(() => {
		if (!isLoading) {
			trigger?.focus();
		}
	});
</script>

<Select.Root disabled={isLoading}>
	<Select.Trigger id="trigger" bind:ref={trigger}>
		<Select.Value placeholder={isLoading ? "Loading" : "Pick one"} />
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
