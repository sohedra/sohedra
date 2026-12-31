<script lang="ts" module>
	/** What the app's other code reaches. */
	export interface DrawerPageApi {
		root?: DrawerRootActions;
		trigger?: LynxElement | null;
		name?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		Drawer,
		type DrawerBackdropProps,
		type DrawerPopupProps,
		type DrawerRootActions,
		type DrawerRootProps,
		type DrawerSnapPoint,
		type DrawerViewportProps,
		Input,
		keepPage,
	} from "../../../../src/index.js";
	import AppNumberField from "../../number-field/fixtures/app-number-field.svelte";
	import AppSlider from "../../slider/fixtures/app-slider.svelte";

	let {
		log = [],
		api = {},
		isInProvider = true,
		leavesOnClose = false,
		hasViewport = true,
		hasSecond = false,
		keepMounted = false,
		appliesOpen = true,
		appliesSnapPoint = true,
		backdrop = {},
		viewport = {},
		popup = {},
		open = $bindable(),
		snapPoint = $bindable(),
		onOpenChange,
		onOpenChangeComplete,
		onSnapPointChange,
		...root
	}: {
		log?: string[];
		api?: DrawerPageApi;
		isInProvider?: boolean;
		/** Whether the app shows another page once the drawer asks to close. */
		leavesOnClose?: boolean;
		hasViewport?: boolean;
		/** Whether the app has another drawer beside this one. */
		hasSecond?: boolean;
		keepMounted?: boolean;
		/** Whether the app takes over what the drawer asks of its `open`, and of its `snapPoint`. */
		appliesOpen?: boolean;
		appliesSnapPoint?: boolean;
		backdrop?: DrawerBackdropProps;
		viewport?: DrawerViewportProps;
		popup?: DrawerPopupProps;
	} & DrawerRootProps = $props();

	let hasLeft = $state(false);
	let actions: DrawerRootActions | undefined = $state();
	let trigger: LynxElement | null = $state.raw(null);
	let name: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.trigger = trigger;
		api.name = name;
	});
</script>

{#snippet content()}
	<Drawer.Popup class="sheet" data-testid="popup" {...popup}>
		<view class="grip" data-testid="grip"></view>
		<Drawer.Title data-testid="heading"><text>Share</text></Drawer.Title>
		<Drawer.Content data-testid="content">
			<Drawer.Description><text data-testid="text">Pick who sees it.</text></Drawer.Description>
			<scroll-view class="people" data-testid="scroller" scroll-orientation="vertical">
				{#each ["Ada", "Grace"] as person (person)}
					<Button data-testid={person} ontap={() => void log.push(person)}>
						<text>{person}</text>
					</Button>
				{/each}
			</scroll-view>
			<Input data-testid="name" bind:ref={name} />
		</Drawer.Content>
		<AppSlider {log} defaultValue={20} />
		<AppNumberField {log} title="Copies" data-testid="copies" defaultValue={0} />
		<Drawer.Close data-testid="close"><text>Done</text></Drawer.Close>
	</Drawer.Popup>
{/snippet}

{#snippet share()}
	<Drawer.Root
		bind:this={actions}
		bind:open={
			() => open,
			(next) => {
				if (appliesOpen) {
					open = next;
				}
			}
		}
		bind:snapPoint={
			() => snapPoint,
			(next: DrawerSnapPoint | null | undefined) => {
				if (appliesSnapPoint) {
					snapPoint = next;
				}
			}
		}
		onOpenChange={(open, details) => {
			log.push(`${open ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(open, details);
			hasLeft = leavesOnClose && !open;
		}}
		onOpenChangeComplete={(open) => {
			log.push(open ? "opened" : "closed");
			onOpenChangeComplete?.(open);
		}}
		onSnapPointChange={(point, details) => {
			log.push(`snap ${point} ${details.reason}`);
			onSnapPointChange?.(point, details);
		}}
		{...root}
	>
		<Drawer.Trigger data-testid="trigger" bind:ref={trigger}><text>Share</text></Drawer.Trigger>
		<Drawer.Portal data-testid="portal" {keepMounted}>
			<Drawer.Backdrop class="shade" data-testid="backdrop" {...backdrop} />
			{#if hasViewport}
				<Drawer.Viewport class="viewport" data-testid="viewport" {...viewport}>
					{@render content()}
				</Drawer.Viewport>
			{:else}
				{@render content()}
			{/if}
		</Drawer.Portal>
	</Drawer.Root>
{/snippet}

{#snippet app()}
	<Drawer.IndentBackground class="behind" data-testid="background" />
	<Drawer.Indent class="app" data-testid="indent">
		{#if !hasLeft}{@render share()}{/if}
		{#if hasSecond}
			<Drawer.Root defaultOpen modal={false} disablePointerDismissal>
				<Drawer.Portal>
					<Drawer.Viewport>
						<Drawer.Popup data-testid="second popup">
							<Drawer.Close data-testid="second close"><text>Done</text></Drawer.Close>
						</Drawer.Popup>
					</Drawer.Viewport>
				</Drawer.Portal>
			</Drawer.Root>
		{/if}
		<Button data-testid="save" ontap={() => void log.push("save")}><text>Save</text></Button>
	</Drawer.Indent>
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#if isInProvider}
		<Drawer.Provider>{@render app()}</Drawer.Provider>
	{:else}
		{@render app()}
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.app {
			transition: transform 300ms;
		}
		.app.ui-active {
			transform: scale(0.95);
		}
		.shade {
			background-color: black;
			opacity: var(--drawer-swipe-remaining);
			transition: opacity 300ms;
		}
		.viewport {
			display: flex;
			justify-content: flex-end;
		}
		.sheet {
			background-color: white;
			transform: translate(
				var(--drawer-swipe-movement-x),
				calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y))
			);
			transition: transform 300ms;
		}
		.sheet.ui-starting-style,
		.sheet.ui-ending-style {
			transform: translateY(100%);
		}
		.grip {
			width: 40px;
			height: 4px;
		}
		.people {
			height: 200px;
		}
	}
</style>
