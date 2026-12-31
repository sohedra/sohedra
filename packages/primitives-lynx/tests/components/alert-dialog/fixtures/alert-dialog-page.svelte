<script lang="ts" module>
	export interface AlertDialogPageApi {
		root?: AlertDialogRootActions;
		stay?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		AlertDialog,
		type AlertDialogRootActions,
		type AlertDialogRootProps,
		Button,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		hasBackdrop = true,
		onOpenChange,
		...root
	}: {
		log?: string[];
		api?: AlertDialogPageApi;
		hasBackdrop?: boolean;
	} & Omit<AlertDialogRootProps<string>, "children"> = $props();

	const handle = AlertDialog.createHandle<string>();
	let actions: AlertDialogRootActions | undefined = $state();
	let stay: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.stay = stay;
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#each ["notes", "plan"] as file (file)}
		<AlertDialog.Trigger data-testid={file} {handle} payload={file}>
			<text>Delete {file}</text>
		</AlertDialog.Trigger>
	{/each}
	<AlertDialog.Root
		bind:this={actions}
		{handle}
		onOpenChange={(open, details) => {
			log.push(`${open ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(open, details);
		}}
		{...root}
	>
		{#snippet children({ payload })}
			<AlertDialog.Portal data-testid="portal">
				{#if hasBackdrop}
					<AlertDialog.Backdrop class="backdrop" data-testid="backdrop" />
				{/if}
				<AlertDialog.Viewport class="viewport" data-testid="viewport">
					<AlertDialog.Popup class="popup" data-testid="popup" initialFocus={() => stay}>
						<AlertDialog.Title data-testid="title">
							<text>Delete {payload ?? "all"}?</text>
						</AlertDialog.Title>
						<AlertDialog.Description><text>It is gone for good.</text></AlertDialog.Description>
						<AlertDialog.Close data-testid="stay" bind:ref={stay}>
							<text>No</text>
						</AlertDialog.Close>
						<Button data-testid="delete" ontap={() => actions?.close()}><text>Delete</text></Button>
					</AlertDialog.Popup>
				</AlertDialog.Viewport>
			</AlertDialog.Portal>
		{/snippet}
	</AlertDialog.Root>
</scroll-view>

<style>
	:global {
		.backdrop {
			background-color: rgba(0, 0, 0, 0.4);
		}
		.viewport {
			display: flex;
			align-items: center;
			justify-content: center;
		}
		.popup {
			width: 300px;
			padding: 24px;
			background-color: white;
		}
	}
</style>
