<script lang="ts">
	import { Button, Combobox, keepPage } from "../../../../src/index.js";

	let { log }: { log: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Combobox.Root
		multiple
		defaultValue={["Berlin"]}
		onOpenChange={(open, { reason }) => void log.push(`${open} ${reason}`)}
	>
		<Combobox.Chips>
			<Combobox.Chip data-testid="chip Berlin" ontap={() => void log.push("Berlin")}>
				{#snippet render({ props })}
					<Button {...props}><text>Berlin</text></Button>
				{/snippet}
			</Combobox.Chip>
			<Combobox.Input data-testid="input" />
		</Combobox.Chips>
	</Combobox.Root>
</scroll-view>
