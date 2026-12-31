<script lang="ts">
	import {
		Collapsible,
		type CollapsiblePanelProps,
		type CollapsibleRootProps,
		type CollapsibleTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		trigger = {},
		panel = {},
		lines = ["It ships on Monday."],
		hasCollapsible = true,
		appliesOpen = true,
		open = $bindable(),
		onOpenChange,
		...root
	}: {
		log?: string[];
		trigger?: CollapsibleTriggerProps;
		panel?: CollapsiblePanelProps;
		lines?: readonly string[];
		hasCollapsible?: boolean;
		/** Whether the app takes over what the collapsible asks of its `open`. */
		appliesOpen?: boolean;
	} & CollapsibleRootProps = $props();
</script>

<scroll-view data-testid="page">
	{#if hasCollapsible}
		<Collapsible.Root
			data-testid="root"
			bind:open={
				() => open,
				(next) => {
					if (appliesOpen) {
						open = next;
					}
				}
			}
			onOpenChange={(open, details) => {
				log.push(`${open ? "open" : "close"} ${details.reason}`);
				onOpenChange?.(open, details);
			}}
			{...root}
		>
			<Collapsible.Trigger class="trigger" data-testid="trigger" {...trigger}>
				<text>Details</text>
			</Collapsible.Trigger>
			<Collapsible.Panel class="panel" data-testid="panel" {...panel}>
				<view class="details">
					{#each lines as line (line)}<text>{line}</text>{/each}
				</view>
			</Collapsible.Panel>
		</Collapsible.Root>
	{/if}
	<text data-testid="state">{open ? "open" : "closed"}</text>
</scroll-view>

<style>
	:global {
		.trigger {
			height: 48px;
		}
		.panel {
			display: flex;
			height: var(--collapsible-panel-height);
			overflow: hidden;
			transition: height 200ms;
		}
		.panel.ui-starting-style,
		.panel.ui-ending-style {
			height: 0;
		}
		.details {
			padding: 16px;
		}
	}
</style>
