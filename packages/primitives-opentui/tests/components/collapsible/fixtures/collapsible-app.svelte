<script lang="ts">
	import {
		Button,
		Collapsible,
		Input,
		type CollapsiblePanelProps,
		type CollapsibleRootProps,
		type CollapsibleTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		root = {},
		trigger = {},
		panel = {},
	}: {
		log?: string[];
		/** Whether the panel is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the collapsible writes to `open`. */
		keepsOpen?: boolean;
		root?: Partial<CollapsibleRootProps>;
		trigger?: Partial<CollapsibleTriggerProps>;
		panel?: Partial<CollapsiblePanelProps>;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Button id="before"><text>Before</text></Button>
	<Collapsible.Root
		bind:open={() => open, (next) => !keepsOpen && (open = next)}
		{...root}
		onOpenChange={(next, details) => {
			log.push(`${next}:${details.reason}`);
			root.onOpenChange?.(next, details);
		}}
	>
		<Collapsible.Trigger id="trigger" backgroundColor="blue" paddingX={1} {...trigger}>
			{#snippet children({ state })}
				<text fg={state.disabled ? "gray" : "white"}>{state.open ? "▼" : "▶"} Details</text>
			{/snippet}
		</Collapsible.Trigger>
		<Collapsible.Panel id="panel" paddingLeft={2} {...panel}>
			<text>It ships on Monday</text>
			<Input id="note" width={10} />
			<Button id="done" onPress={() => (open = false)}><text>Done</text></Button>
		</Collapsible.Panel>
	</Collapsible.Root>
	<Button id="after"><text>After</text></Button>
</box>
