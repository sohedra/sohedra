<script lang="ts">
	import { Button, Combobox } from "../../../../src/index.js";

	let {
		log = [],
		inside = false,
		disabled = false,
	}: { log?: string[]; inside?: boolean; disabled?: boolean } = $props();
</script>

{#snippet field()}<Combobox.Input id="input" width={10} />{/snippet}

<scrollbox id="page" width="100%" height="100%" focusable>
	<Combobox.Root
		items={["Apple"]}
		{disabled}
		onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
	>
		<Combobox.Label id="label" flexDirection="row" gap={1} alignSelf="flex-start">
			<text>Fruit</text>
			<Button id="help" onPress={() => void log.push("help")}><text>?</text></Button>
		</Combobox.Label>
		{#if !inside}{@render field()}{/if}
		<Combobox.Trigger id="trigger"><text>Pick</text></Combobox.Trigger>
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup id="popup"
					>{#if inside}{@render field()}{/if}</Combobox.Popup
				>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</scrollbox>
