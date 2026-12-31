<script lang="ts">
	import {
		Button,
		Drawer,
		type DrawerPopupProps,
		type DrawerPopupState,
		type DrawerRootActions,
		type DrawerRootProps,
		type DrawerSnapPoint,
		type DrawerTriggerProps,
		type DrawerViewportProps,
	} from "../../../../src/index.js";

	type Side = "bottom" | "top" | "left" | "right";

	let {
		log = [],
		side = "bottom",
		open: givenOpen,
		keepsOpen = false,
		snapPoint: givenSnapPoint,
		root = {},
		trigger = {},
		keepMounted = false,
		backdrop = true,
		viewport = {},
		popup = {},
		onState,
		mounted = true,
	}: {
		log?: string[];
		/** The edge the drawer lies at. */
		side?: Side;
		open?: boolean;
		/** The app drops what the drawer writes to `open`. */
		keepsOpen?: boolean;
		snapPoint?: DrawerSnapPoint | null;
		root?: Partial<DrawerRootProps>;
		trigger?: Partial<DrawerTriggerProps>;
		keepMounted?: boolean;
		backdrop?: boolean;
		/** `false` for none. */
		viewport?: Partial<DrawerViewportProps> | false;
		popup?: Partial<DrawerPopupProps>;
		/** Hears each state that the popup's children are given. */
		onState?: (state: DrawerPopupState) => void;
		mounted?: boolean;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	const snapPointGiven = $derived(givenSnapPoint);
	let snapPoint = $derived(snapPointGiven);
	let actions: DrawerRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);
	export const snappedTo = () => snapPoint;

	const LEAVES = { bottom: "down", top: "up", left: "left", right: "right" } as const;
	const isUpright = $derived(side === "bottom" || side === "top");
	const place = $derived<Partial<DrawerViewportProps>>({
		flexDirection: isUpright ? "column" : "row",
		justifyContent: side === "bottom" || side === "right" ? "flex-end" : "flex-start",
	});
	const bound = {
		get: () => open,
		set: (next: boolean | undefined) => {
			if (!keepsOpen) {
				open = next;
			}
		},
	};
</script>

{#snippet panel()}
	<Drawer.Popup
		id="popup"
		border
		borderStyle="rounded"
		{...isUpright ? { height: 12 } : { width: 20 }}
		{...popup}
	>
		{#snippet children({ state })}
			<text id="handle">{(onState?.({ ...state }), "====")}</text>
			<Drawer.Title id="title"><text>Share</text></Drawer.Title>
			<Drawer.Content id="content"><text id="words">Pick who sees it.</text></Drawer.Content>
			<Drawer.Close id="close"><text>Done</text></Drawer.Close>
		{/snippet}
	</Drawer.Popup>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Button id="page" onPress={() => void log.push("page")}><text>Page</text></Button>
	{#if mounted}
		<Drawer.Root
			bind:this={actions}
			bind:open={bound.get, bound.set}
			bind:snapPoint
			swipeDirection={LEAVES[side]}
			{...root}
			onOpenChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				root.onOpenChange?.(next, details);
			}}
			onSnapPointChange={(next, details) => {
				log.push(`snap ${next}:${details.reason}`);
				root.onSnapPointChange?.(next, details);
			}}
		>
			<Drawer.Trigger id="trigger" {...trigger}><text>Share</text></Drawer.Trigger>
			<Drawer.Portal {keepMounted}>
				{#if backdrop}<Drawer.Backdrop id="backdrop" />{/if}
				{#if viewport}
					<Drawer.Viewport id="viewport" {...place} {...viewport}>
						{@render panel()}
					</Drawer.Viewport>
				{:else}
					{@render panel()}
				{/if}
			</Drawer.Portal>
		</Drawer.Root>
	{/if}
</box>
