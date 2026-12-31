<script lang="ts" module>
	export interface DetachedDialogApi {
		handle?: DialogHandle<string>;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		Dialog,
		type DialogHandle,
		type DialogRootProps,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		files = ["notes", "plan"],
		hasDialog = true,
		...root
	}: {
		log?: string[];
		api?: DetachedDialogApi;
		/** Each file has a row with a trigger. */
		files?: readonly string[];
		hasDialog?: boolean;
	} & Omit<DialogRootProps<string>, "children"> = $props();

	const handle = Dialog.createHandle<string>();
	const triggers: Record<string, LynxElement | null> = $state({});
	$effect(() => {
		api.handle = handle;
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#each files as file (file)}
		<Dialog.Trigger
			class="more"
			id={file}
			data-testid={file}
			bind:ref={() => triggers[file] ?? null, (element) => (triggers[file] = element)}
			{handle}
			payload={`${file}.md`}
		>
			<text>{file}</text>
		</Dialog.Trigger>
	{/each}
	<Button data-testid="other" ontap={() => handle.openWithPayload("draft.md")}>
		<text>Other</text>
	</Button>
	{#if hasDialog}
		<Dialog.Root
			{handle}
			modal={false}
			onOpenChange={(open, { reason, trigger }) => {
				const of = files.find((file) => trigger !== undefined && triggers[file] === trigger);
				log.push(`${open ? "open" : "close"} ${reason}${of ? ` ${of}` : ""}`);
			}}
			{...root}
		>
			{#snippet children({ payload })}
				<Dialog.Portal>
					<Dialog.Popup class="popup" data-testid="popup">
						<Dialog.Title data-testid="file"><text>{payload ?? "nothing"}</text></Dialog.Title>
						<Dialog.Close data-testid="close"><text>Done</text></Dialog.Close>
					</Dialog.Popup>
				</Dialog.Portal>
			{/snippet}
		</Dialog.Root>
	{/if}
</scroll-view>

<style>
	:global {
		.more {
			width: 44px;
			height: 44px;
		}
	}
</style>
