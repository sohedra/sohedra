<script lang="ts">
	import { Accordion, Button, Input } from "../../../../src/index.js";
	import AppButton from "../../popover/fixtures/app-button.svelte";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page">
	<Accordion.Root defaultValue={["order"]}>
		<Accordion.Item value="order">
			{#snippet render({ props, state, children })}
				<view {...props} data-testid="order">
					<text data-testid="order-state">{state.index} {state.open ? "open" : "closed"}</text>
					{@render children?.()}
				</view>
			{/snippet}
			<Accordion.Trigger ontap={() => void log.push("order")}>
				{#snippet render({ props, state })}
					<AppButton {...props} data-testid="order-trigger">
						Order {state.open ? "▲" : "▼"}
					</AppButton>
				{/snippet}
			</Accordion.Trigger>
			<Accordion.Panel data-testid="order-panel">
				{#snippet render({ props, children })}
					<scroll-view {...props}>{@render children?.()}</scroll-view>
				{/snippet}
				<Button data-testid="copy" ontap={() => void log.push("copy")}><text>Copy</text></Button>
				<Input data-testid="note" />
			</Accordion.Panel>
		</Accordion.Item>
		<Accordion.Item value="invoice">
			<Accordion.Trigger data-testid="invoice-trigger">
				<text>Invoice</text>
				<Button data-testid="print" oncatchtap={() => void log.push("print")}>
					<text>Print</text>
				</Button>
			</Accordion.Trigger>
			<Accordion.Panel data-testid="invoice-panel">
				<Accordion.Root>
					{#each ["address", "taxes"] as name (name)}
						<Accordion.Item value={name} data-testid={name}>
							<Accordion.Trigger data-testid="{name}-trigger">
								<text>{name}</text>
							</Accordion.Trigger>
							<Accordion.Panel data-testid="{name}-panel"><text>All {name}</text></Accordion.Panel>
						</Accordion.Item>
					{/each}
				</Accordion.Root>
			</Accordion.Panel>
		</Accordion.Item>
	</Accordion.Root>
</scroll-view>
