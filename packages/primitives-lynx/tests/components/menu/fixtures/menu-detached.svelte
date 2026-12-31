<script lang="ts" module>
	export interface DetachedMenuApi {
		handle?: MenuHandle<string>;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		keepPage,
		Menu,
		type MenuHandle,
		type MenuRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		files = ["notes", "plan"],
		hasMenu = true,
		isPlanOff = false,
		...root
	}: {
		log?: string[];
		api?: DetachedMenuApi;
		/** Each file has a row with a trigger. */
		files?: readonly string[];
		hasMenu?: boolean;
		isPlanOff?: boolean;
	} & Omit<MenuRootProps<string>, "children"> = $props();

	const handle = Menu.createHandle<string>();
	const triggers: Record<string, LynxElement | null> = $state({});
	$effect(() => {
		api.handle = handle;
	});
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#each files as file (file)}
		<Menu.Trigger
			class="more"
			id={file}
			data-testid={file}
			disabled={isPlanOff && file === "plan"}
			bind:ref={() => triggers[file] ?? null, (element) => (triggers[file] = element)}
			{handle}
			payload={`${file}.md`}
		>
			<text>{file}</text>
		</Menu.Trigger>
	{/each}
	<Button data-testid="other" ontap={() => handle.open("plan")}><text>Other</text></Button>
	{#if hasMenu}
		<Menu.Root
			{handle}
			modal={false}
			onOpenChange={(open, { reason, trigger }) => {
				const of = files.find((file) => trigger !== undefined && triggers[file] === trigger);
				log.push(`${open ? "open" : `close ${reason}`}${of ? ` ${of}` : ""}`);
			}}
			{...root}
		>
			{#snippet children({ payload })}
				<Menu.Portal>
					<Menu.Positioner data-testid="positioner">
						<Menu.Popup class="popup" data-testid="popup">
							<Menu.Viewport data-testid="viewport">
								<text data-testid="file">{payload}</text>
								<Menu.Item class="item" label="Open" data-testid="Open">
									<text>Open</text>
								</Menu.Item>
								<Menu.Item class="item" label="Delete" data-testid="Delete">
									<text>Delete</text>
								</Menu.Item>
							</Menu.Viewport>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			{/snippet}
		</Menu.Root>
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.more {
			width: 44px;
			height: 44px;
		}
		.popup {
			padding: 8px;
			background-color: white;
		}
		.item {
			height: 44px;
		}
	}
</style>
