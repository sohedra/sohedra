<!-- A view menu with a checkbox, a choice and two submenus, one with another in it, and what happened. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import {
		Menu,
		type MenuCheckboxItemProps,
		type MenuSubmenuRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		wrap = {},
		submenu = {},
		isDisabled = false,
	}: {
		log?: string[];
		wrap?: MenuCheckboxItemProps;
		submenu?: MenuSubmenuRootProps;
		/** Whether the first submenu's trigger is disabled. */
		isDisabled?: boolean;
	} = $props();

	const heard = (name: string) => ({
		onOpenChange: (open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name}:${open}:${reason}`),
	});
</script>

{#snippet popup(id: string, content: Snippet)}
	<Menu.Portal>
		<Menu.Positioner id={`${id}-positioner`} align="start">
			<Menu.Popup {id}>{@render content()}</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#snippet theme()}
	<Menu.RadioGroup
		defaultValue="light"
		onValueChange={(value: string) => void log.push(`theme:${value}`)}
	>
		{#each ["light", "dark"] as value (value)}
			<Menu.RadioItem {value} label={value} id={value}>
				<text>{value}</text>
				<Menu.RadioItemIndicator id={`${value}-on`}><text>*</text></Menu.RadioItemIndicator>
			</Menu.RadioItem>
		{/each}
	</Menu.RadioGroup>
	<Menu.SubmenuRoot {...heard("more")}>
		<Menu.SubmenuTrigger label="more" id="more"><text>more</text></Menu.SubmenuTrigger>
		{@render popup("more-popup", deepest)}
	</Menu.SubmenuRoot>
{/snippet}
{#snippet deepest()}
	<Menu.Item label="contrast" id="contrast"><text>contrast</text></Menu.Item>
{/snippet}
{#snippet zoom()}
	<Menu.Item label="in" id="in"><text>in</text></Menu.Item>
{/snippet}
{#snippet view()}
	<Menu.CheckboxItem
		label="wrap"
		id="wrap"
		onCheckedChange={(checked) => void log.push(`wrap:${checked}`)}
		{...wrap}
	>
		<text>wrap</text>
		<Menu.CheckboxItemIndicator id="wrap-on"><text>*</text></Menu.CheckboxItemIndicator>
	</Menu.CheckboxItem>
	<Menu.SubmenuRoot {...heard("theme")} {...submenu}>
		<Menu.SubmenuTrigger label="theme" disabled={isDisabled} id="theme"
			><text>theme</text></Menu.SubmenuTrigger
		>
		{@render popup("theme-popup", theme)}
	</Menu.SubmenuRoot>
	<Menu.SubmenuRoot {...heard("zoom")}>
		<Menu.SubmenuTrigger label="zoom" id="zoom"><text>zoom</text></Menu.SubmenuTrigger>
		{@render popup("zoom-popup", zoom)}
	</Menu.SubmenuRoot>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Menu.Root {...heard("view")}>
		<Menu.Trigger id="trigger"><text>View</text></Menu.Trigger>
		{@render popup("popup", view)}
	</Menu.Root>
</box>
