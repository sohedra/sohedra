<!-- A settings dialog, whose controls an app wrapped in its own fields. -->
<script lang="ts">
	import {
		AlertDialog,
		Checkbox,
		Combobox,
		Dialog,
		Input,
		Menu,
		Popover,
		Select,
		Slider,
	} from "../../../../src/index.js";
	import Field from "./dialog-field.svelte";

	let { log = [], modal = true }: { log?: string[]; modal?: boolean } = $props();

	const told = (name: string) => (value: unknown, details: { reason: string }) =>
		void log.push(`${name}:${String(value)}:${details.reason}`);
</script>

<Dialog.Root {modal} defaultOpen onOpenChange={told("dialog")}>
	<Dialog.Trigger id="trigger"><text>Settings</text></Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Popup id="popup" top={1} left={2} border>
			<Field label="Name"><Input id="name" onValueChange={told("name")} /></Field>
			<Field label="Wrap">
				<Checkbox.Root id="wrap" onCheckedChange={told("wrap")}>
					{#snippet children({ state })}<text>{state.checked ? "[x]" : "[ ]"}</text>{/snippet}
				</Checkbox.Root>
			</Field>
			<Field label="Size">
				<Slider.Root id="size" defaultValue={5} max={10} width={10} onValueChange={told("size")}>
					<Slider.Control id="control" height={1}>
						<Slider.Track height={1} width="100%">
							<Slider.Thumb id="thumb"><text>o</text></Slider.Thumb>
						</Slider.Track>
					</Slider.Control>
				</Slider.Root>
			</Field>
			<Field label="Theme">
				<Select.Root onValueChange={told("theme")} onOpenChange={told("select")}>
					<Select.Trigger id="theme"><Select.Value placeholder="Any" /></Select.Trigger>
					<Select.Portal>
						<Select.Positioner>
							<Select.Popup id="themes" border>
								<Select.Item id="light" value="light"><text>light</text></Select.Item>
								<Select.Item id="dark" value="dark"><text>dark</text></Select.Item>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
			</Field>
			<Field label="Font">
				<Combobox.Root
					items={["Mono", "Sans"]}
					onValueChange={told("font")}
					onOpenChange={told("combobox")}
				>
					<Combobox.Input id="font" />
					<Combobox.Portal>
						<Combobox.Positioner>
							<Combobox.Popup id="fonts" border>
								<Combobox.List>
									<Combobox.Collection>
										{#snippet children(item: string)}
											<Combobox.Item id={item} value={item}><text>{item}</text></Combobox.Item>
										{/snippet}
									</Combobox.Collection>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
			</Field>
			<Field label="More">
				<Menu.Root onOpenChange={told("menu")}>
					<Menu.Trigger id="more"><text>...</text></Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup id="actions" border>
								<Menu.Item id="reset" onPress={() => void log.push("reset")}
									><text>Reset</text></Menu.Item
								>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Field>
			<Field label="Help">
				<Popover.Root onOpenChange={told("popover")}>
					<Popover.Trigger id="help"><text>?</text></Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner side="right">
							<Popover.Popup id="tip" border><text>Any font</text></Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			</Field>
			<AlertDialog.Root onOpenChange={told("alert")}>
				<AlertDialog.Trigger id="delete"><text>Delete</text></AlertDialog.Trigger>
				<AlertDialog.Portal>
					<AlertDialog.Popup id="sure" top={4} left={30} border>
						<AlertDialog.Close id="no"><text>No</text></AlertDialog.Close>
					</AlertDialog.Popup>
				</AlertDialog.Portal>
			</AlertDialog.Root>
			<Dialog.Close id="done"><text>Done</text></Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
