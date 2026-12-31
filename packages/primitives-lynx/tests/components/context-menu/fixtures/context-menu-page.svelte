<script lang="ts" module>
	/** What the app's other code reaches. */
	export interface ContextMenuPageApi {
		root?: ContextMenuRootActions;
		save?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		ContextMenu,
		type ContextMenuPopupProps,
		type ContextMenuPositionerProps,
		type ContextMenuRootActions,
		type ContextMenuRootProps,
		type ContextMenuTriggerProps,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		hasFace = false,
		isFaceOff = false,
		hasBackdrop = false,
		hasArrow = false,
		hasTrigger = true,
		keepMounted = false,
		trigger = {},
		positioner = {},
		popup = {},
		open = $bindable(),
		onOpenChange,
		...root
	}: {
		log?: string[];
		api?: ContextMenuPageApi;
		/** Whether the photo has a face in it, with a context menu of its own. */
		hasFace?: boolean;
		isFaceOff?: boolean;
		hasBackdrop?: boolean;
		hasArrow?: boolean;
		hasTrigger?: boolean;
		keepMounted?: boolean;
		trigger?: ContextMenuTriggerProps;
		positioner?: ContextMenuPositionerProps;
		popup?: ContextMenuPopupProps;
	} & ContextMenuRootProps = $props();

	let actions: ContextMenuRootActions | undefined = $state();
	let save: LynxElement | null = $state.raw(null);
	let isPinned = $state(false);
	let size = $state("small");
	$effect(() => {
		api.root = actions;
		api.save = save;
	});
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<ContextMenu.Root
		bind:this={actions}
		bind:open
		onOpenChange={(open, details) => {
			log.push(`${open ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(open, details);
		}}
		{...root}
	>
		{#if hasTrigger}
			<ContextMenu.Trigger class="photo" data-testid="photo" {...trigger}>
				<text data-testid="name">Beach</text>
				<Button data-testid="like" ontap={() => void log.push("like")}><text>Like</text></Button>
				{#if hasFace}
					<ContextMenu.Root
						disabled={isFaceOff}
						onOpenChange={(open) => void log.push(`face ${open}`)}
					>
						<ContextMenu.Trigger data-testid="face"><text>Ada</text></ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup data-testid="face popup">
									<ContextMenu.Item label="Rename"><text>Rename</text></ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				{/if}
			</ContextMenu.Trigger>
		{/if}
		<ContextMenu.Portal data-testid="portal" {keepMounted}>
			{#if hasBackdrop}
				<ContextMenu.Backdrop class="shade" data-testid="backdrop" />
			{/if}
			<ContextMenu.Positioner data-testid="positioner" {...positioner}>
				<ContextMenu.Popup class="menu" data-testid="popup" {...popup}>
					{#if hasArrow}<ContextMenu.Arrow class="arrow" data-testid="arrow" />{/if}
					<ContextMenu.Item
						class="item"
						label="Copy"
						data-testid="Copy"
						ontap={() => void log.push("Copy")}
					>
						<text>Copy</text>
					</ContextMenu.Item>
					<ContextMenu.CheckboxItem
						class="item"
						label="Pin"
						data-testid="Pin"
						bind:checked={isPinned}
					>
						<text>Pin</text>
					</ContextMenu.CheckboxItem>
					<ContextMenu.RadioGroup bind:value={size}>
						<ContextMenu.RadioItem class="item" label="Large" value="large" data-testid="Large">
							<text>Large</text>
						</ContextMenu.RadioItem>
					</ContextMenu.RadioGroup>
					<ContextMenu.SubmenuRoot>
						<ContextMenu.SubmenuTrigger class="item" label="Share" data-testid="Share">
							<text>Share</text>
						</ContextMenu.SubmenuTrigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner data-testid="Share positioner">
								<ContextMenu.Popup class="menu" data-testid="Share popup">
									<ContextMenu.Item
										class="item"
										label="Mail"
										data-testid="Mail"
										ontap={() => void log.push("Mail")}
									>
										<text>Mail</text>
									</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.SubmenuRoot>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
	<Button data-testid="save" bind:ref={save} ontap={() => void log.push("save")}>
		<text>Save</text>
	</Button>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.photo {
			width: 300px;
			height: 400px;
		}
		.photo.ui-popup-open {
			opacity: 0.8;
		}
		.shade {
			background-color: rgba(0, 0, 0, 0.3);
		}
		.menu {
			min-width: 160px;
			background-color: white;
		}
		.item {
			height: 44px;
		}
		.arrow {
			width: 12px;
			height: 12px;
		}
	}
</style>
