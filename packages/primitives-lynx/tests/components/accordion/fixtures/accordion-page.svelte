<script lang="ts">
	import {
		Accordion,
		type AccordionItemProps,
		type AccordionPanelProps,
		type AccordionRootProps,
		type AccordionTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["shipping", "returns", "sizes"],
		items = {},
		trigger = {},
		panel = {},
		hasAccordion = true,
		value = $bindable(),
		onValueChange,
		...root
	}: {
		log?: string[];
		names?: readonly string[];
		/** Props for the items, by name. */
		items?: Record<string, AccordionItemProps>;
		trigger?: AccordionTriggerProps;
		panel?: AccordionPanelProps;
		hasAccordion?: boolean;
	} & AccordionRootProps<string> = $props();
</script>

<scroll-view data-testid="page">
	{#if hasAccordion}
		<Accordion.Root
			data-testid="accordion"
			bind:value
			onValueChange={(value, details) => {
				log.push(`[${value.join()}] ${details.reason}`);
				onValueChange?.(value, details);
			}}
			{...root}
		>
			{#each names as name (name)}
				{const { onOpenChange, ...item } = $derived(items[name] ?? {})}
				<Accordion.Item
					class="item"
					data-testid={name}
					value={name}
					onOpenChange={(open, details) => {
						log.push(`${open ? "open" : "close"} ${name}`);
						onOpenChange?.(open, details);
					}}
					{...item}
				>
					<Accordion.Header data-testid="{name}-header">
						<Accordion.Trigger class="trigger" data-testid="{name}-trigger" {...trigger}
							><text>About {name}</text></Accordion.Trigger
						>
					</Accordion.Header>
					<Accordion.Panel class="panel" data-testid="{name}-panel" {...panel}
						><view class="answer"><text>All of {name}.</text></view></Accordion.Panel
					>
				</Accordion.Item>
			{/each}
		</Accordion.Root>
	{/if}
</scroll-view>

<style>
	:global {
		.item {
			border-bottom: 1px solid #e4e7eb;
		}
		.trigger {
			height: 48px;
			padding: 0 16px;
		}
		.trigger.ui-disabled {
			opacity: 0.4;
		}
		.panel {
			height: var(--accordion-panel-height);
			overflow: hidden;
			transition: height 200ms;
		}
		.panel.ui-starting-style,
		.panel.ui-ending-style {
			height: 0;
		}
		.answer {
			padding: 8px 16px 16px;
		}
	}
</style>
