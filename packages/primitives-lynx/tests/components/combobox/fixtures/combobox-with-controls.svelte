<script lang="ts">
	import {
		Button,
		Field,
		Input,
		keepPage,
		NumberField,
		PasswordField,
		Select,
		Slider,
	} from "../../../../src/index.js";
	import AppCombobox, { type AppComboboxProps } from "./app-combobox.svelte";

	let { log = [], hasAdd = true, ...combobox }: AppComboboxProps & { hasAdd?: boolean } = $props();
</script>

{#snippet footer()}
	{#if hasAdd}
		<Button data-testid="add" ontap={() => void log.push("add")}><text>Add a city</text></Button>
	{/if}
	<Field.Root><Input data-testid="note" /></Field.Root>
	<PasswordField.Root><PasswordField.Input data-testid="code" /></PasswordField.Root>
	<NumberField.Root
		defaultValue={5}
		onValueChange={(value) => void log.push(`distance ${String(value)}`)}
	>
		<NumberField.Input data-testid="distance" />
	</NumberField.Root>
	<Slider.Root defaultValue={5} onValueChange={(value) => void log.push(`size ${String(value)}`)}>
		<Slider.Control><Slider.Thumb data-testid="size" /></Slider.Control>
	</Slider.Root>
	<Select.Root
		onOpenChange={(open, { reason }) => void log.push(`sort ${open ? "open" : "close"} ${reason}`)}
	>
		<Select.Trigger data-testid="sort"><Select.Value placeholder="Sort" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup data-testid="sort popup">
					<Select.Item value="name" label="Name" data-testid="Name"><text>Name</text></Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<AppCombobox {log} {footer} {...combobox} />
	<Button data-testid="save"><text>Save</text></Button>
</scroll-view>
