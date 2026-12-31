<script lang="ts">
	import { Menu } from "../../../../src/index.js";

	let {
		log = [],
		keeps = false,
	}: {
		log?: string[];
		/** The app drops what the items write to its choices. */
		keeps?: boolean;
	} = $props();

	const sizes = $state([{ name: "small" }, { name: "large" }]);
	let wrap = $state(false);
	let size = $state(sizes[0]!);
	let more = $state(false);

	export const held = () => ({ wrap, size: size.name });
	export const isMoreOpen = () => more;
	export const setMore = (next: boolean) => void (more = next);
	export const setWrap = (next: boolean) => void (wrap = next);
	export const setSize = (index: number) => void (size = sizes[index]!);
</script>

<Menu.Root>
	<Menu.Trigger id="trigger"><text>View</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup id="popup">
				<Menu.CheckboxItem
					id="item wrap"
					bind:checked={() => wrap, (next) => !keeps && (wrap = next)}
					onCheckedChange={(next) => void log.push(`wrap:${next}`)}
				>
					{#snippet children({ state })}<text>wrap {state.checked ? "on" : "off"}</text>{/snippet}
				</Menu.CheckboxItem>
				<Menu.RadioGroup
					bind:value={() => size, (next) => !keeps && (size = next)}
					onValueChange={(next) => void log.push(next.name)}
				>
					{#each sizes as value (value.name)}
						<Menu.RadioItem id={`item ${value.name}`} {value}>
							{#snippet children({ state })}
								<text>{value.name} {state.checked ? "on" : "off"}</text>
							{/snippet}
						</Menu.RadioItem>
					{/each}
				</Menu.RadioGroup>
				<Menu.SubmenuRoot bind:open={more}>
					<Menu.SubmenuTrigger id="item more"><text>more</text></Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup id="popup more">
								<Menu.Item><text>zoom</text></Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
