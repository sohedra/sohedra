<script lang="ts">
	import { Dialog, type DialogRootProps } from "../../../../src/index.js";

	let {
		log = [],
		names = ["notes.txt", "plan.md"],
		suffix = "",
		root = {},
		inside = false,
		mounted = true,
	}: {
		log?: string[];
		/** The files, each with a trigger. */
		names?: string[];
		/** What follows each payload. */
		suffix?: string;
		root?: Partial<DialogRootProps<string>>;
		/** Whether the triggers are in the Root, which then has no handle. */
		inside?: boolean;
		/** Whether there is a Root. */
		mounted?: boolean;
	} = $props();

	export const handle = Dialog.createHandle<string>();
</script>

{#snippet triggers()}
	{#each names as name (name)}
		<Dialog.Trigger
			id={`trigger ${name}`}
			handle={inside ? undefined : handle}
			payload={`${name}${suffix}`}
		>
			{#snippet children({ state })}<text>{name} {state.open ? "▲" : "▼"}</text>{/snippet}
		</Dialog.Trigger>
	{/each}
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#if !inside}{@render triggers()}{/if}
	{#if mounted}
		<Dialog.Root
			handle={inside ? undefined : handle}
			{...root}
			onOpenChange={(open, { reason, trigger }) =>
				void log.push(`${open}:${reason}:${trigger?.renderable?.id}`)
			}
		>
			{#snippet children({ payload })}
				{#if inside}{@render triggers()}{/if}
				<Dialog.Portal>
					<Dialog.Popup id="popup" top={5} border>
						<text id="file">{payload ?? "no file"}</text>
						<Dialog.Close id="close"><text>Close</text></Dialog.Close>
					</Dialog.Popup>
				</Dialog.Portal>
			{/snippet}
		</Dialog.Root>
	{/if}
</box>
