<script lang="ts" module>
	import type {
		AccordionItemProps,
		AccordionPanelProps,
		AccordionTriggerProps,
	} from "../../../../src/index.js";

	/** An item of the app: its name, which is its value unless `item` says another, and its parts' props. */
	export interface AppItem {
		name: string;
		item?: Partial<AccordionItemProps>;
		trigger?: Partial<AccordionTriggerProps>;
		panel?: Partial<AccordionPanelProps>;
	}
</script>

<script lang="ts">
	import { Accordion, Button, Input, type AccordionRootProps } from "../../../../src/index.js";

	let {
		log = [],
		value: givenValue,
		keepsValue = false,
		root = {},
		items = [{ name: "Shipping" }, { name: "Returns" }, { name: "Payment" }],
	}: {
		log?: string[];
		/** The open items, as the app holds them. */
		value?: string[];
		/** The app drops what the accordion writes to `value`. */
		keepsValue?: boolean;
		root?: Partial<AccordionRootProps<string>>;
		items?: AppItem[];
	} = $props();

	const valueGiven = $derived(givenValue);
	let value = $derived(valueGiven);
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Accordion.Root
		id="root"
		bind:value={() => value, (next) => !keepsValue && (value = next)}
		{...root}
		onValueChange={(next, details) => {
			log.push(`${next.join("+") || "none"}:${details.reason}`);
			root.onValueChange?.(next, details);
		}}
	>
		{#each items as { name, item, trigger, panel } (name)}
			<Accordion.Item id={`item ${name}`} value={name} {...item}>
				<Accordion.Header id={`header ${name}`} flexDirection="row" gap={1}>
					<Accordion.Trigger
						id={`trigger ${name}`}
						backgroundColor="blue"
						paddingX={1}
						{...trigger}
					>
						{#snippet children({ state })}
							<text fg={state.disabled ? "gray" : "white"}>
								{state.open ? "▼" : "▶"} {state.index + 1}. {name}
							</text>
						{/snippet}
					</Accordion.Trigger>
					<Button id={`edit ${name}`} onPress={() => void log.push(`edit ${name}`)}>
						<text>Edit</text>
					</Button>
				</Accordion.Header>
				<Accordion.Panel id={`panel ${name}`} paddingLeft={2} {...panel}>
					<text>About {name}</text>
					<Input id={`note ${name}`} width={10} />
				</Accordion.Panel>
			</Accordion.Item>
		{/each}
	</Accordion.Root>
	<Button id="after"><text>After</text></Button>
</box>
