<script lang="ts">
	import { Menu } from "@sohedra/primitives-opentui/menu";

	let last = $state("none");
	let wraps = $state(true);
	let theme = $state("Light");
	const names = ["Copy", "Cut", "Paste", "Delete"];
</script>

<text>Last: {last}</text>
<Menu.Root>
	<Menu.Trigger border focusedBorderColor="#38bdf8" alignSelf="flex-start"
		><text>File</text></Menu.Trigger
	>
	<Menu.Portal>
		<Menu.Positioner align="start">
			<Menu.Popup border backgroundColor="#1e293b" width={14}>
				{#each names as name (name)}
					<Menu.Item disabled={name === "Paste"} onPress={() => (last = name)}>
						{#snippet render({ props, state, children })}
							<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
								{@render children?.()}
							</box>
						{/snippet}
						<text>{name}</text>
					</Menu.Item>
				{/each}
				<Menu.CheckboxItem bind:checked={wraps}
					><text>{wraps ? "[x]" : "[ ]"} Wrap</text></Menu.CheckboxItem
				>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger>
						{#snippet render({ props, state, children })}
							<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
								{@render children?.()}
							</box>
						{/snippet}
						<text>Theme ›</text>
					</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup border backgroundColor="#1e293b" width={12}>
								<Menu.RadioGroup bind:value={theme}>
									{#each ["Light", "Dark"] as value (value)}
										<Menu.RadioItem {value}
											><text>{theme === value ? "•" : " "} {value}</text></Menu.RadioItem
										>
									{/each}
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
