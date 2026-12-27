<script lang="ts">
	import {
		Button,
		Dialog,
		Popover,
		Select,
		type PopoverRootProps,
		type SelectRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		around = "popover",
		panel = {},
		select = {},
		opener = false,
		backdrop = false,
	}: {
		log?: string[];
		around?: "popover" | "dialog";
		panel?: Partial<PopoverRootProps>;
		select?: Partial<SelectRootProps<string>>;
		opener?: boolean;
		/** Whether the select has a Backdrop of its own. */
		backdrop?: boolean;
	} = $props();

	let open = $state(false);
	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
	const fruit = { gala: "Gala", fuji: "Fuji" };
</script>

{#snippet content()}
	{#if opener}
		<Button id="opener" onPress={() => (open = true)}><text>Choose</text></Button>
	{/if}
	<Select.Root bind:open items={fruit} onOpenChange={told("select")} {...select}>
		<Select.Trigger id="trigger"><Select.Value placeholder="Pick an apple" /></Select.Trigger>
		<Select.Portal>
			{#if backdrop}<Select.Backdrop />{/if}
			<Select.Positioner side="right">
				<Select.Popup id="popup" border>
					{#each Object.entries(fruit) as [value, label] (value)}
						<Select.Item id={`item ${label}`} {value}>
							{#snippet children({ state })}
								<text>{state.highlighted ? "› " : ""}{label}</text>
							{/snippet}
						</Select.Item>
					{/each}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#if around === "popover"}
		<Popover.Root defaultOpen onOpenChange={told("popover")} {...panel}>
			<Popover.Trigger id="filters"><text>Filters</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="panel" border>{@render content()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else}
		<Dialog.Root defaultOpen onOpenChange={told("dialog")}>
			<Dialog.Portal>
				<Dialog.Backdrop />
				<Dialog.Popup id="panel" position="absolute" top={2} border>
					{@render content()}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	<box id="outside" position="absolute" top={14}><text>Outside</text></box>
</box>
