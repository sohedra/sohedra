<!-- Two popovers that the app opens, each beside its own box, and neither takes focus. -->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { SvelteSet } from "svelte/reactivity";

	import { Popover } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	const opened = new SvelteSet<string>();
	export const open = (name: string) => void opened.add(name);

	const boxes: Record<string, OpenTUIElement | null> = $state({ news: null, tips: null });
</script>

<box width="100%" height="100%" alignItems="flex-start" gap={4}>
	{#each ["news", "tips"] as name (name)}
		<box bind:this={boxes[name]}><text>{name}</text></box>
		<Popover.Root
			bind:open={
				() => opened.has(name), (next) => void (next ? opened.add(name) : opened.delete(name))
			}
			onOpenChange={(next, { reason }) => void log.push(`${name}:${next}:${reason}`)}
		>
			<Popover.Portal>
				<Popover.Positioner anchor={boxes[name]} side="right">
					<Popover.Popup id={`${name} popup`} initialFocus={false}
						><text>About {name}</text></Popover.Popup
					>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{/each}
</box>
