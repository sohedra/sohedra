<!-- What opens a popup or a panel in a fieldset, and what closes a dialog and a popover from one in them. -->
<script lang="ts">
	import {
		Accordion,
		AlertDialog,
		Collapsible,
		Dialog,
		Drawer,
		Fieldset,
		Menu,
		Popover,
	} from "../../../../src/index.js";

	let {
		log = [],
		isOff = false,
		opened,
	}: {
		/** What asked to open or to close. */
		log?: string[];
		isOff?: boolean;
		/** The popup that is open, with a Close in a fieldset of its own. */
		opened?: "dialog" | "popover";
	} = $props();

	/** The app opens nothing: it only hears what asks to open. */
	const closed = () => false;
	const stay = () => {};
	const tell = (name: string, open: boolean) => void log.push(`${name} ${open}`);
</script>

<Fieldset.Root disabled={isOff}>
	<Dialog.Root bind:open={closed, stay} onOpenChange={(open) => tell("dialog", open)}>
		<Dialog.Trigger id="dialog"><text>dialog</text></Dialog.Trigger>
	</Dialog.Root>
	<AlertDialog.Root bind:open={closed, stay} onOpenChange={(open) => tell("alert", open)}>
		<AlertDialog.Trigger id="alert"><text>alert</text></AlertDialog.Trigger>
	</AlertDialog.Root>
	<Drawer.Root bind:open={closed, stay} onOpenChange={(open) => tell("drawer", open)}>
		<Drawer.Trigger id="drawer"><text>drawer</text></Drawer.Trigger>
	</Drawer.Root>
	<Popover.Root bind:open={closed, stay} onOpenChange={(open) => tell("popover", open)}>
		<Popover.Trigger id="popover"><text>popover</text></Popover.Trigger>
	</Popover.Root>
	<Popover.Root bind:open={closed, stay} onOpenChange={(open) => tell("hover popover", open)}>
		<Popover.Trigger id="hover popover" openOnHover delay={0}><text>hover</text></Popover.Trigger>
	</Popover.Root>
	<Menu.Root bind:open={closed, stay} onOpenChange={(open) => tell("menu", open)}>
		<Menu.Trigger id="menu"><text>menu</text></Menu.Trigger>
	</Menu.Root>
	<Collapsible.Root bind:open={closed, stay} onOpenChange={(open) => tell("collapsible", open)}>
		<Collapsible.Trigger id="collapsible"><text>collapsible</text></Collapsible.Trigger>
	</Collapsible.Root>
	<Accordion.Root bind:value={() => [], stay} onValueChange={() => tell("accordion", true)}>
		<Accordion.Item value="item">
			<Accordion.Header>
				<Accordion.Trigger id="accordion"><text>accordion</text></Accordion.Trigger>
			</Accordion.Header>
		</Accordion.Item>
	</Accordion.Root>
</Fieldset.Root>
<Dialog.Root open={opened === "dialog"} onOpenChange={(open) => tell("open dialog", open)}>
	<Dialog.Portal>
		<Dialog.Popup>
			<Fieldset.Root disabled={isOff}>
				<Dialog.Close id="close dialog"><text>close</text></Dialog.Close>
			</Fieldset.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
<Popover.Root open={opened === "popover"} onOpenChange={(open) => tell("open popover", open)}>
	<Popover.Trigger id="opener"><text>opener</text></Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Fieldset.Root disabled={isOff}>
					<Popover.Close id="close popover"><text>close</text></Popover.Close>
				</Fieldset.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
