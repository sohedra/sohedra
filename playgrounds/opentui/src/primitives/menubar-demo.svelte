<script lang="ts">
	import { Menu } from "@sohedra/primitives-opentui/menu";
	import { Menubar } from "@sohedra/primitives-opentui/menubar";

	import { showFocus } from "../show-focus.js";

	const menus = [
		{ name: "File", items: ["New", "Open", "Save"] },
		{ name: "Edit", items: ["Undo", "Redo"] },
		{ name: "View", items: ["Zoom in", "Zoom out"] },
	];
	let last = $state("none");
</script>

<Menubar gap={1}>
	{#each menus as { name, items } (name)}
		<Menu.Root>
			<Menu.Trigger {@attach showFocus}>
				{#snippet children({ state })}
					<text fg={state.open ? "#38bdf8" : "#ffffff"}>{name}</text>
				{/snippet}
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="start">
					<Menu.Popup border backgroundColor="#1e293b" width={14}>
						{#each items as item (item)}
							<Menu.Item onPress={() => (last = item)}>
								{#snippet render({ props, state, children })}
									<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
										{@render children?.()}
									</box>
								{/snippet}
								<text>{item}</text>
							</Menu.Item>
						{/each}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{/each}
</Menubar>
<text>Last: {last}</text>
