<!--
  A menu as a page has it: every item kind, a labelled group, a radio group, a separator, a
  disabled item and a submenu, or (with `filterable`) a filter input, Clear, Empty and a list.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		modal = true,
		filterable = false,
		defaultOpen = false,
	}: { modal?: boolean; filterable?: boolean; defaultOpen?: boolean } = $props();
</script>

{#snippet items()}
	<Menu.Item>New file</Menu.Item>
	<Menu.Item disabled>Save</Menu.Item>
	<Menu.LinkItem href="#settings">Settings</Menu.LinkItem>
	<Menu.Separator />
	<Menu.Group>
		<Menu.GroupLabel>View</Menu.GroupLabel>
		<Menu.CheckboxItem defaultChecked>
			<Menu.CheckboxItemIndicator keepMounted />
			Show sidebar
		</Menu.CheckboxItem>
		<Menu.CheckboxItem>
			<Menu.CheckboxItemIndicator keepMounted />
			Show minimap
		</Menu.CheckboxItem>
	</Menu.Group>
	<Menu.Group>
		<Menu.GroupLabel>Sort</Menu.GroupLabel>
		<Menu.RadioGroup defaultValue="name">
			<Menu.RadioItem value="name"><Menu.RadioItemIndicator keepMounted />Name</Menu.RadioItem>
			<Menu.RadioItem value="date"><Menu.RadioItemIndicator keepMounted />Date</Menu.RadioItem>
		</Menu.RadioGroup>
	</Menu.Group>
	<Menu.SubmenuRoot>
		<Menu.SubmenuTrigger>Share</Menu.SubmenuTrigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Item>Email</Menu.Item>
					<Menu.Item>Messages</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{/snippet}

<main style="padding-top: 200px">
	<h1>Editor</h1>
	{#if filterable}
		<Menu.FilterProvider>
			<Menu.Root {modal} {defaultOpen}>
				<Menu.Trigger data-testid="trigger">Actions</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Input aria-label="Filter actions" />
							<Menu.Clear aria-label="Clear filter" />
							<Menu.Empty>No actions</Menu.Empty>
							<Menu.List>
								<Menu.Group>
									<Menu.GroupLabel>Clipboard</Menu.GroupLabel>
									<Menu.Item>Copy</Menu.Item>
									<Menu.Item>Paste</Menu.Item>
								</Menu.Group>
							</Menu.List>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</Menu.FilterProvider>
	{:else}
		<Menu.Root {modal} {defaultOpen}>
			<Menu.Trigger data-testid="trigger">File</Menu.Trigger>
			<Menu.Portal>
				<Menu.Backdrop />
				<Menu.Positioner>
					<Menu.Popup>
						<Menu.Arrow />
						<Menu.Viewport>
							{@render items()}
						</Menu.Viewport>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{/if}
</main>
