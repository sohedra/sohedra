<script lang="ts">
	import {
		AlertDialog,
		type AlertDialogRootActions,
		type AlertDialogRootProps,
		Button,
	} from "../../../../src/index.js";

	let {
		log = [],
		root = {},
		names = ["notes.txt", "plan.md"],
		cover = "backdrop",
	}: {
		log?: string[];
		root?: Partial<AlertDialogRootProps<string>>;
		/** The files, each with a trigger. */
		names?: string[];
		/** What is around the popup. */
		cover?: "backdrop" | "viewport" | "nothing";
	} = $props();

	export const handle = AlertDialog.createHandle<string>();
	let actions: AlertDialogRootActions | undefined = $state();
	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
</script>

{#snippet panel(file: string | undefined)}
	<AlertDialog.Popup id="popup" top={cover === "viewport" ? undefined : 6} border>
		{#snippet children({ state })}
			<AlertDialog.Title><text>Delete {file ?? "it"}?</text></AlertDialog.Title>
			<AlertDialog.Description>
				<text>{state.nested ? "In a dialog" : "For good"}</text>
			</AlertDialog.Description>
			<AlertDialog.Close id="keep"><text>Keep</text></AlertDialog.Close>
			<Button id="delete" onPress={() => void log.push(`delete ${file}`)}>
				<text>Delete</text>
			</Button>
		{/snippet}
	</AlertDialog.Popup>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#each names as name (name)}
		<AlertDialog.Trigger id={`trigger ${name}`} {handle} payload={name}>
			{#snippet children({ state })}<text>{name} {state.open ? "▲" : "▼"}</text>{/snippet}
		</AlertDialog.Trigger>
	{/each}
	<AlertDialog.Root
		bind:this={actions}
		{handle}
		{...root}
		onOpenChange={(open, details) => {
			log.push(`${open}:${details.reason}`);
			root.onOpenChange?.(open, details);
		}}
	>
		{#snippet children({ payload })}
			<AlertDialog.Portal>
				{#if cover === "backdrop"}<AlertDialog.Backdrop id="backdrop" />{/if}
				{#if cover === "viewport"}
					<AlertDialog.Viewport id="viewport" alignItems="center" justifyContent="center">
						{@render panel(payload)}
					</AlertDialog.Viewport>
				{:else}
					{@render panel(payload)}
				{/if}
			</AlertDialog.Portal>
		{/snippet}
	</AlertDialog.Root>
	<Button id="after" marginTop={12} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
