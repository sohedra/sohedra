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
		<Menu.Positioner data-testid={`${id}-positioner`} align="start">
			<Menu.Popup data-testid={id}>{@render content()}</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#snippet theme()}
	<Menu.RadioGroup
		defaultValue="light"
		onValueChange={(value: string) => void log.push(`theme:${value}`)}
	>
		{#each ["light", "dark"] as value (value)}
			<Menu.RadioItem {value} label={value} data-testid={value}>
				<text>{value}</text>
				<Menu.RadioItemIndicator data-testid={`${value}-on`}><text>*</text></Menu.RadioItemIndicator
				>
			</Menu.RadioItem>
		{/each}
	</Menu.RadioGroup>
	<Menu.SubmenuRoot {...heard("more")}>
		<Menu.SubmenuTrigger label="more" data-testid="more"><text>more</text></Menu.SubmenuTrigger>
		{@render popup("more-popup", deepest)}
	</Menu.SubmenuRoot>
{/snippet}
{#snippet deepest()}
	<Menu.Item label="contrast" data-testid="contrast"><text>contrast</text></Menu.Item>
{/snippet}
{#snippet zoom()}
	<Menu.Item label="in" data-testid="in"><text>in</text></Menu.Item>
{/snippet}
{#snippet view()}
	<Menu.CheckboxItem
		label="wrap"
		data-testid="wrap"
		onCheckedChange={(checked) => void log.push(`wrap:${checked}`)}
		{...wrap}
	>
		<text>wrap</text>
		<Menu.CheckboxItemIndicator data-testid="wrap-on"><text>*</text></Menu.CheckboxItemIndicator>
	</Menu.CheckboxItem>
	<Menu.SubmenuRoot {...heard("theme")} {...submenu}>
		<Menu.SubmenuTrigger label="theme" disabled={isDisabled} data-testid="theme"
			><text>theme</text></Menu.SubmenuTrigger
		>
		{@render popup("theme-popup", theme)}
	</Menu.SubmenuRoot>
	<Menu.SubmenuRoot {...heard("zoom")}>
		<Menu.SubmenuTrigger label="zoom" data-testid="zoom"><text>zoom</text></Menu.SubmenuTrigger>
		{@render popup("zoom-popup", zoom)}
	</Menu.SubmenuRoot>
{/snippet}

<view>
	<Menu.Root {...heard("view")}>
		<Menu.Trigger data-testid="trigger"><text>View</text></Menu.Trigger>
		{@render popup("popup", view)}
	</Menu.Root>
</view>
