<script lang="ts" module>
	export type DialogStart =
		| "steppers"
		| "radios"
		| "tabs"
		| "toolbar"
		| "a toolbar with a toggle"
		| "slider"
		| "fields"
		| "chips"
		| "a combobox"
		| "a list"
		| "nothing on";
</script>

<!-- A dialog whose first controls are those of `start`, with a button to close it after them. -->
<script lang="ts">
	import {
		Button,
		Combobox,
		Dialog,
		Input,
		keepPage,
		NumberField,
		Radio,
		RadioGroup,
		Slider,
		Tabs,
		Toggle,
		Toolbar,
	} from "../../../../src/index.js";

	let { start, log = [] }: { start: DialogStart; log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Dialog.Root onOpenChange={(open) => void log.push(open ? "open" : "close")}>
		<Dialog.Trigger data-testid="trigger"><text>Edit</text></Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup">
				{#if start === "steppers"}
					<NumberField.Root defaultValue={1}>
						<NumberField.Group>
							<NumberField.Decrement data-testid="less"><text>-</text></NumberField.Decrement>
							<NumberField.Input data-testid="amount" />
							<NumberField.Increment data-testid="more"><text>+</text></NumberField.Increment>
						</NumberField.Group>
					</NumberField.Root>
				{:else if start === "radios"}
					<RadioGroup defaultValue="large">
						<Radio.Root value="small" data-testid="small" />
						<Radio.Root value="large" data-testid="large" />
					</RadioGroup>
				{:else if start === "tabs"}
					<Tabs.Root defaultValue="font">
						<Tabs.List activateOnFocus>
							<Tabs.Tab value="page" data-testid="page tab"><text>Page</text></Tabs.Tab>
							<Tabs.Tab value="font" data-testid="font tab"><text>Font</text></Tabs.Tab>
						</Tabs.List>
					</Tabs.Root>
				{:else if start === "toolbar"}
					<Toolbar.Root>
						<Toolbar.Button disabled focusableWhenDisabled={false} data-testid="undo">
							<text>Undo</text>
						</Toolbar.Button>
						<Toolbar.Input data-testid="zoom" />
						<Toolbar.Button data-testid="redo"><text>Redo</text></Toolbar.Button>
					</Toolbar.Root>
				{:else if start === "a toolbar with a toggle"}
					<Toolbar.Root>
						<Toolbar.Button disabled>
							{#snippet render({ props })}
								<Toggle {...props} data-testid="bold"><text>Bold</text></Toggle>
							{/snippet}
						</Toolbar.Button>
						<Toolbar.Button data-testid="redo"><text>Redo</text></Toolbar.Button>
					</Toolbar.Root>
				{:else if start === "slider"}
					<Slider.Root defaultValue={40}>
						<Slider.Control>
							<Slider.Track>
								<Slider.Thumb data-testid="volume" />
							</Slider.Track>
						</Slider.Control>
					</Slider.Root>
				{:else if start === "fields"}
					<Input disabled data-testid="id" />
					<Input data-testid="name" />
				{:else if start === "chips"}
					<Combobox.Root multiple defaultValue={["Ada"]} items={["Ada", "Alan"]}>
						<Combobox.Chips>
							<Combobox.Chip>
								<text>Ada</text>
								<Combobox.ChipRemove data-testid="remove"><text>x</text></Combobox.ChipRemove>
							</Combobox.Chip>
							<Combobox.Input data-testid="people" />
						</Combobox.Chips>
					</Combobox.Root>
				{:else if start === "a combobox"}
					<Combobox.Root defaultValue="Ada" items={["Ada", "Alan"]}>
						<Combobox.Clear data-testid="clear" />
						<Combobox.Trigger data-testid="open"><text>v</text></Combobox.Trigger>
						<Combobox.Input data-testid="person" />
					</Combobox.Root>
				{:else if start === "a list"}
					<Combobox.Root inline open items={["Ada", "Alan"]}>
						<Combobox.List>
							<Combobox.Item value="Ada" data-testid="Ada"><text>Ada</text></Combobox.Item>
							<Combobox.Item value="Alan"><text>Alan</text></Combobox.Item>
						</Combobox.List>
						<Combobox.Input data-testid="person" />
					</Combobox.Root>
				{:else}
					<Button disabled><text>Save</text></Button>
					<Slider.Root disabled>
						<Slider.Control><Slider.Thumb /></Slider.Control>
					</Slider.Root>
				{/if}
				<Dialog.Close data-testid="close"><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</scroll-view>
