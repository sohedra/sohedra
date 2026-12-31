<script lang="ts">
	import { Button, Combobox, Dialog, Form, type ComboboxRootProps } from "../../../../src/index.js";

	let {
		log = [],
		inDialog = false,
		keepMounted = false,
		inForm = false,
		removable = false,
		root = {},
		items = ["Open", "Rename", "Close"],
	}: {
		log?: string[];
		/** Whether the list is in a dialog, whose `open` is the combobox's. */
		inDialog?: boolean;
		/** Whether the closed dialog stays mounted. */
		keepMounted?: boolean;
		inForm?: boolean;
		/** A button in each item. */
		removable?: boolean;
		root?: Partial<ComboboxRootProps<string>>;
		items?: string[];
	} = $props();

	let open = $state(true);
	export const setOpen = (next: boolean) => void (open = next);
</script>

{#snippet commands()}
	<Combobox.Root
		inline
		bind:open
		{items}
		onValueChange={(value, { reason }) => void log.push(`${value}:${reason}`)}
		onOpenChange={(next, { reason }) => void log.push(`${next}:${reason}`)}
		{...root}
	>
		<Combobox.Input id="input" width={12} />
		<Combobox.Clear id="clear" />
		<Combobox.Empty id="empty"><text>Nothing</text></Combobox.Empty>
		<Combobox.List id="list" width={14}>
			<Combobox.Collection>
				{#snippet children(name: string)}
					<Combobox.Item id={`item ${name}`} value={name}>
						{#snippet children({ state })}
							<text>{name}{state.highlighted ? " ›" : ""}{state.selected ? " ✓" : ""}</text>
							{#if removable}
								<Button id={`remove ${name}`}><text>x</text></Button>
							{/if}
						{/snippet}
					</Combobox.Item>
				{/snippet}
			</Combobox.Collection>
		</Combobox.List>
	</Combobox.Root>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	{#if inDialog}
		<Dialog.Root
			bind:open
			onOpenChange={(next, { reason }) => void log.push(`dialog:${next}:${reason}`)}
		>
			<Dialog.Trigger id="commands"><text>Commands</text></Dialog.Trigger>
			<Dialog.Portal {keepMounted}>
				<Dialog.Popup id="dialog" position="absolute" top={2} border>
					{@render commands()}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{:else if inForm}
		<Form onFormSubmit={() => void log.push("submit")}>{@render commands()}</Form>
	{:else}
		{@render commands()}
	{/if}
	<Button id="after"><text>After</text></Button>
</box>
