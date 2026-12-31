<script lang="ts" module>
	export interface DetachedPopoverApi {
		handle?: Popover.Handle<string>;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { Button, keepPage, Popover, type PopoverRootProps } from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		people = ["Ada", "Grace"],
		contents = [],
		hasPopover = true,
		isGraceOff = false,
		...root
	}: {
		log?: string[];
		api?: DetachedPopoverApi;
		people?: readonly string[];
		/** Each content the viewport made. */
		contents?: string[];
		hasPopover?: boolean;
		isGraceOff?: boolean;
	} & Omit<PopoverRootProps<string>, "children"> = $props();

	const handle = Popover.createHandle<string>();
	const triggers: Record<string, LynxElement | null> = $state({});
	$effect(() => {
		api.handle = handle;
	});
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#each people as person (person)}
		<Popover.Trigger
			class="person"
			id={person}
			data-testid={person}
			disabled={isGraceOff && person === "Grace"}
			bind:ref={() => triggers[person] ?? null, (element) => (triggers[person] = element)}
			{handle}
			payload={`${person}'s card`}
		>
			<text>{person}</text>
		</Popover.Trigger>
	{/each}
	<Button data-testid="other" ontap={() => handle.open("Grace")}><text>Of the week</text></Button>
	{#if hasPopover}
		<Popover.Root
			{handle}
			onOpenChange={(open, { reason, trigger }) => {
				const of = people.find((person) => trigger !== undefined && triggers[person] === trigger);
				log.push(`${open ? "open" : `close ${reason}`}${of ? ` ${of}` : ""}`);
			}}
			{...root}
		>
			{#snippet children({ payload })}
				<Popover.Portal>
					<Popover.Positioner data-testid="positioner">
						<Popover.Popup class="card" data-testid="popup">
							<Popover.Viewport data-testid="viewport">
								<text
									data-testid="card"
									{@attach () => untrack(() => void contents.push(payload ?? ""))}
								>
									{payload}
								</text>
							</Popover.Viewport>
							<Popover.Close data-testid="done"><text>Done</text></Popover.Close>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			{/snippet}
		</Popover.Root>
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.person {
			height: 44px;
		}
		.card {
			padding: 16px;
			background-color: white;
		}
	}
</style>
