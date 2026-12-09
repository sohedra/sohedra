<!-- The `DialogMultipleCombobox` and `DialogSingleCombobox`: an inline combobox of `fruits` inside a Dialog ("Fruit chooser") whose open state is the fixture's own (`defaultOpen` first). -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	const fruits = ["Apple", "Apricot", "Banana", "Grape", "Orange"];

	let { multiple = false, defaultOpen = true }: { multiple?: boolean; defaultOpen?: boolean } =
		$props();

	// svelte-ignore state_referenced_locally
	let open = $state(defaultOpen);
	const inputId = $props.id();
</script>

{#snippet list()}
	<Combobox.List>
		<Combobox.Collection>
			{#snippet children(item: string)}
				<Combobox.Item value={item}>{item}</Combobox.Item>
			{/snippet}
		</Combobox.Collection>
	</Combobox.List>
{/snippet}

{#if multiple}
	<Combobox.Root multiple items={fruits} inline>
		<Dialog.Root bind:open>
			<Dialog.Trigger>Trigger</Dialog.Trigger>
			<Dialog.Portal>
				<!-- Positioned, so it sits above the modal backdrop. -->
				<Dialog.Popup style="position: relative" aria-label="Fruit chooser">
					<Combobox.Chips>
						<Combobox.Input data-testid="dialog-input" />
						{@render list()}
					</Combobox.Chips>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	</Combobox.Root>
{:else}
	<Combobox.Root items={fruits} bind:open inline>
		<Dialog.Root bind:open>
			<Dialog.Trigger data-testid="dialog-trigger">
				<Combobox.Value>
					{#snippet children(value: string | null)}{value == null
							? "Select a fruit"
							: value}{/snippet}
				</Combobox.Value>
			</Dialog.Trigger>
			<Dialog.Portal>
				<!-- Positioned, so it sits above the modal backdrop. -->
				<Dialog.Popup style="position: relative" aria-label="Fruit chooser">
					<div>
						<label for={inputId}>Fruit</label>
						<Combobox.Input id={inputId} data-testid="dialog-input" placeholder="e.g. Apple" />
					</div>
					{@render list()}
					<Dialog.Close>Done</Dialog.Close>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	</Combobox.Root>
{/if}
