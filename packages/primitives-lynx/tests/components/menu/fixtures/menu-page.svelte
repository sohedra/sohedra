<script lang="ts" module>
	/** What the app's other code reaches. */
	export interface MenuPageApi {
		root?: MenuRootActions;
		trigger?: LynxElement | null;
		save?: LynxElement | null;
	}
	export const FILE: readonly AppEntry[] = [
		{ name: "New" },
		{ name: "Open" },
		{ name: "Rename" },
		{ name: "Delete" },
	];
	/** With submenus of two levels. */
	export const FILE_AND_MORE: readonly AppEntry[] = [
		{ name: "New" },
		{
			kind: "submenu",
			name: "Recent",
			entries: [
				{ name: "notes" },
				{ kind: "submenu", name: "Older", entries: [{ name: "plan" }, { name: "todo" }] },
				{ name: "report" },
			],
		},
		{
			kind: "submenu",
			name: "Share",
			entries: [{ name: "Mail" }, { name: "Link" }],
		},
		{ name: "Delete" },
	];
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		DirectionProvider,
		Input,
		keepPage,
		keepScroll,
		Menu,
		type MenuArrowProps,
		type MenuBackdropProps,
		type MenuClearProps,
		type MenuEmptyProps,
		type MenuFilterProviderProps,
		type MenuInputProps,
		type MenuListProps,
		type MenuPopupProps,
		type MenuPositionerProps,
		type MenuRootActions,
		type MenuRootProps,
		type MenuTriggerProps,
	} from "../../../../src/index.js";
	import MenuEntries, { type AppEntry, type AppParts } from "./menu-entries.svelte";

	let {
		log = [],
		api = {},
		entries = FILE,
		parts = {},
		direction = "ltr",
		hasBackdrop = false,
		hasTrigger = true,
		keepMounted = false,
		appliesOpen = true,
		trigger = {},
		backdrop = {},
		positioner = {},
		popup = {},
		arrow = {},
		list = {},
		provider,
		hasInput = true,
		input = {},
		clear = {},
		empty = {},
		hasFooter = false,
		hasNote = false,
		open = $bindable(),
		onOpenChange,
		onOpenChangeComplete,
		...root
	}: {
		log?: string[];
		api?: MenuPageApi;
		entries?: readonly AppEntry[];
		parts?: AppParts;
		direction?: "ltr" | "rtl";
		hasBackdrop?: boolean;
		hasTrigger?: boolean;
		keepMounted?: boolean;
		/** Whether the app takes over what the menu asks of its `open`. */
		appliesOpen?: boolean;
		trigger?: MenuTriggerProps;
		backdrop?: MenuBackdropProps;
		positioner?: MenuPositionerProps;
		popup?: MenuPopupProps;
		arrow?: MenuArrowProps;
		list?: MenuListProps;
		/** Gives the menu a search field, with these props for what is around it. */
		provider?: MenuFilterProviderProps;
		hasInput?: boolean;
		input?: MenuInputProps;
		clear?: MenuClearProps;
		empty?: MenuEmptyProps;
		/** Whether the popup has a button beside the items. */
		hasFooter?: boolean;
		/** Whether the page has a text field beside the menu. */
		hasNote?: boolean;
	} & MenuRootProps = $props();

	let actions: MenuRootActions | undefined = $state();
	let triggerElement: LynxElement | null = $state.raw(null);
	let save: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.trigger = triggerElement;
		api.save = save;
	});
</script>

{#snippet menu()}
	<Menu.Root
		bind:this={actions}
		bind:open={
			() => open,
			(next) => {
				if (appliesOpen) {
					open = next;
				}
			}
		}
		onOpenChange={(open, details) => {
			log.push(`${open ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(open, details);
		}}
		onOpenChangeComplete={(open) => {
			log.push(open ? "opened" : "closed");
			onOpenChangeComplete?.(open);
		}}
		{...root}
	>
		{#if hasTrigger}
			<Menu.Trigger class="trigger" data-testid="trigger" bind:ref={triggerElement} {...trigger}>
				<text>File</text>
			</Menu.Trigger>
		{/if}
		<Menu.Portal data-testid="portal" {keepMounted}>
			{#if hasBackdrop}
				<Menu.Backdrop class="backdrop" data-testid="backdrop" {...backdrop} />
			{/if}
			<Menu.Positioner data-testid="positioner" align="start" {...positioner}>
				<Menu.Popup class="popup" data-testid="popup" {...popup}>
					<Menu.Arrow class="arrow" data-testid="arrow" {...arrow} />
					{#if provider}
						{#if hasInput}
							<Menu.Input class="input" data-testid="input" placeholder="Search" {...input} />
						{/if}
						<Menu.Clear class="pin" data-testid="clear" {...clear}><text>×</text></Menu.Clear>
						<Menu.Empty data-testid="empty" {...empty}>
							<text>Nothing is called so</text>
						</Menu.Empty>
					{/if}
					<Menu.List class="list" data-testid="list" {...list}>
						<MenuEntries {entries} {parts} {log} />
					</Menu.List>
					{#if hasFooter}
						<Button data-testid="footer"><text>More commands</text></Button>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<DirectionProvider {direction}>
	<scroll-view
		data-testid="page"
		class="page"
		scroll-orientation="vertical"
		onlayoutchange={keepPage}
		onscroll={keepScroll}
	>
		{#if provider}
			<Menu.FilterProvider
				{...provider}
				onValueChange={(query, details) => {
					log.push(`query "${query}" ${details.reason}`);
					provider?.onValueChange?.(query, details);
				}}
			>
				{@render menu()}
			</Menu.FilterProvider>
		{:else}
			{@render menu()}
		{/if}
		<Button class="save" data-testid="save" bind:ref={save} ontap={() => void log.push("save")}>
			<text>Save</text>
		</Button>
		{#if hasNote}<Input data-testid="note" />{/if}
	</scroll-view>
</DirectionProvider>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
			padding: 24px;
		}
		.trigger,
		.save {
			height: 48px;
			padding: 0 16px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.trigger.ui-popup-open {
			background-color: #e4e7eb;
		}
		.trigger.ui-disabled,
		.item.ui-disabled {
			opacity: 0.4;
		}
		.backdrop {
			background-color: rgba(0, 0, 0, 0.3);
			transition: opacity 150ms;
		}
		.popup {
			min-width: 200px;
			padding: 8px;
			border-radius: 16px;
			background-color: white;
			transition: opacity 150ms;
		}
		.popup.ui-starting-style,
		.popup.ui-ending-style,
		.backdrop.ui-starting-style,
		.backdrop.ui-ending-style {
			opacity: 0;
		}
		.arrow {
			width: 12px;
			height: 12px;
			background-color: white;
			transform: rotate(45deg);
		}
		.input {
			height: 44px;
		}
		.item {
			display: flex;
			flex-direction: row;
			align-items: center;
			height: 44px;
			padding: 0 12px;
			border-radius: 10px;
		}
		.item.ui-highlighted,
		.item.ui-popup-open {
			background-color: #e6f0ff;
		}
		.check {
			width: 24px;
		}
		.hint {
			margin-left: auto;
		}
		.pin {
			width: 44px;
			height: 44px;
		}
		.separator {
			height: 1px;
			margin: 8px 0;
			background-color: #e4e7eb;
		}
		.group-label {
			padding: 8px 12px;
		}
	}
</style>
