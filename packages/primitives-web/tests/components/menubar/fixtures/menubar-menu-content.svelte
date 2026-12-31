<!--
  Renders a menu's items, submenus and radio groups from their definitions, itself included for
  nested submenus. Its module holds the three menus the menubar fixtures render.
-->
<script module lang="ts">
	export interface RadioItem {
		type: "radioItem";
		label: string;
		value: string;
		testId?: string;
		disabled?: boolean;
	}

	export type ContentItem =
		| {
				type: "item";
				label: string;
				testId?: string;
				disabled?: boolean;
				closeOnClick?: boolean;
				onClick?: () => void;
		  }
		| {
				type: "submenu";
				label: string;
				testId?: string;
				disabled?: boolean;
				menuTestId?: string;
				items: ContentItem[];
		  }
		| { type: "radioGroup"; defaultValue?: string; items: RadioItem[] }
		| RadioItem;

	export interface MenuDefinition {
		label: string;
		triggerTestId?: string;
		menuTestId?: string;
		items: ContentItem[];
	}

	export const menuContents: Record<string, MenuDefinition> = {
		file: {
			label: "File",
			triggerTestId: "file-trigger",
			menuTestId: "file-menu",
			items: [
				{ type: "item", label: "Open", testId: "file-item-1" },
				{ type: "item", label: "Save", testId: "file-item-2" },
				{
					type: "submenu",
					label: "Share",
					testId: "share-trigger",
					menuTestId: "share-menu",
					items: [
						{ type: "item", label: "Email", testId: "share-item-1" },
						{ type: "item", label: "Print", testId: "share-item-2" },
					],
				},
			],
		},
		edit: {
			label: "Edit",
			triggerTestId: "edit-trigger",
			menuTestId: "edit-menu",
			items: [
				{ type: "item", label: "Copy", testId: "edit-item-1" },
				{ type: "item", label: "Paste", testId: "edit-item-2" },
			],
		},
		view: {
			label: "View",
			triggerTestId: "view-trigger",
			menuTestId: "view-menu",
			items: [
				{ type: "item", label: "Zoom In", testId: "view-item-1" },
				{ type: "item", label: "Zoom Out", testId: "view-item-2" },
				{
					type: "submenu",
					label: "Layout",
					testId: "layout-trigger",
					menuTestId: "layout-menu",
					items: [
						{
							type: "radioGroup",
							defaultValue: "single",
							items: [
								{
									type: "radioItem",
									value: "single",
									label: "Single column",
									testId: "layout-item-1",
								},
								{
									type: "radioItem",
									value: "two",
									label: "Two columns",
									testId: "layout-item-2",
								},
							],
						},
					],
				},
			],
		},
	};
</script>

<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	// oxlint-disable-next-line import/no-self-import, import/no-cycle -- a submenu renders its items with this component
	import Self from "./menubar-menu-content.svelte";

	let { items }: { items: ContentItem[] } = $props();
</script>

{#each items as item, index (index)}
	{#if item.type === "item"}
		<Menu.Item
			disabled={item.disabled}
			closeOnClick={item.closeOnClick}
			onclick={item.onClick}
			data-testid={item.testId}
		>
			{item.label}
		</Menu.Item>
	{:else if item.type === "submenu"}
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger data-testid={item.testId}>{item.label}</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner data-testid={item.menuTestId}>
					<Menu.Popup>
						<Self items={item.items} />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{:else if item.type === "radioGroup"}
		<Menu.RadioGroup defaultValue={item.defaultValue}>
			<Self items={item.items} />
		</Menu.RadioGroup>
	{:else}
		<Menu.RadioItem value={item.value} disabled={item.disabled} data-testid={item.testId}>
			{item.label}
		</Menu.RadioItem>
	{/if}
{/each}
