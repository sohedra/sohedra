<script lang="ts">
	import {
		AlertDialog,
		Button,
		Dialog,
		type DialogRootProps,
		keepPage,
		Menu,
		Popover,
		Select,
	} from "../../../../src/index.js";

	type HeardOpen = (open: boolean, details: { reason: string }) => void;

	let {
		log = [],
		forceRender = false,
		hasMore = true,
		onInnerOpenChange,
		...root
	}: {
		log?: string[];
		/** On the inner dialog's backdrop. */
		forceRender?: boolean;
		/** Whether the inner dialog is on the page. */
		hasMore?: boolean;
		onInnerOpenChange?: DialogRootProps["onOpenChange"];
	} & DialogRootProps = $props();

	const heard = (name: string): HeardOpen => {
		return (open, { reason }) => void log.push(`${name} ${open ? "open" : "close"} ${reason}`);
	};
	let isLeaving = $state(false);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Dialog.Root defaultOpen onOpenChange={heard("outer")} {...root}>
		<Dialog.Trigger data-testid="trigger"><text>Settings</text></Dialog.Trigger>
		<Dialog.Portal data-testid="portal">
			<Dialog.Backdrop data-testid="backdrop" />
			<Dialog.Popup data-testid="popup">
				<Dialog.Title data-testid="title"><text>Settings</text></Dialog.Title>
				{#if hasMore}
					<Dialog.Root
						onOpenChange={(open, details) => {
							heard("inner")(open, details);
							onInnerOpenChange?.(open, details);
						}}
					>
						<Dialog.Trigger data-testid="more"><text>More</text></Dialog.Trigger>
						<Dialog.Portal data-testid="inner portal">
							<Dialog.Backdrop data-testid="inner backdrop" {forceRender} />
							<Dialog.Popup data-testid="inner popup">
								<text data-testid="inner title">More settings</text>
								<Dialog.Root onOpenChange={heard("third")}>
									<Dialog.Trigger data-testid="most"><text>Most</text></Dialog.Trigger>
									<Dialog.Portal>
										<Dialog.Popup data-testid="third popup"
											><text data-testid="third text">All settings</text></Dialog.Popup
										>
									</Dialog.Portal>
								</Dialog.Root>
								<Dialog.Close data-testid="inner close"><text>Back</text></Dialog.Close>
							</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				{/if}
				<Button data-testid="leave" ontap={() => (isLeaving = true)}><text>Leave</text></Button>
				<AlertDialog.Root bind:open={isLeaving} onOpenChange={heard("alert")}>
					<AlertDialog.Portal>
						<AlertDialog.Popup data-testid="alert popup">
							<AlertDialog.Close data-testid="stay"><text>Stay</text></AlertDialog.Close>
						</AlertDialog.Popup>
					</AlertDialog.Portal>
				</AlertDialog.Root>
				<Popover.Root onOpenChange={heard("popover")}>
					<Popover.Trigger data-testid="popover"><text>Why?</text></Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup data-testid="popover popup"><text>Because</text></Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
				<Menu.Root onOpenChange={heard("menu")}>
					<Menu.Trigger data-testid="menu"><text>File</text></Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="menu popup">
								<Menu.Item data-testid="Copy" label="Copy"><text>Copy</text></Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
				<Select.Root items={[{ value: "en", label: "English" }]} onOpenChange={heard("select")}>
					<Select.Trigger data-testid="select"
						><Select.Value placeholder="Language" /></Select.Trigger
					>
					<Select.Portal>
						<Select.Positioner>
							<Select.Popup data-testid="select popup">
								<Select.Item value="en" data-testid="English"><text>English</text></Select.Item>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
				<Dialog.Close data-testid="close"><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</scroll-view>
