<script lang="ts">
	import { Menu } from "@sohedra/primitives-opentui/menu";
	import type { Snippet } from "svelte";

	/** What the menu hands any of its rows. */
	interface Row {
		props: Record<string, unknown>;
		state: { highlighted: boolean };
		children?: Snippet | undefined;
	}

	let last = $state("none");
	let wraps = $state(true);
	let theme = $state("Light");
	const names = ["Copy", "Cut", "Paste", "Delete"];
</script>

{#snippet row({ props, state, children }: Row)}
	<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
		{@render children?.()}
	</box>
{/snippet}

<text>Last: {last}</text>
<Menu.Root>
	<Menu.Trigger border focusedBorderColor="#38bdf8" alignSelf="flex-start">
		<text>File</text>
	</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner align="start">
			<Menu.Popup border backgroundColor="#1e293b" width={14}>
				{#each names as name (name)}
					<Menu.Item disabled={name === "Paste"} onPress={() => (last = name)} render={row}>
						<text fg={name === "Paste" ? "#777777" : "#ffffff"}>{name}</text>
					</Menu.Item>
				{/each}
				<Menu.CheckboxItem bind:checked={wraps} render={row}>
					<text>{wraps ? "[x]" : "[ ]"} Wrap</text>
				</Menu.CheckboxItem>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger render={row}>
						<text>Theme ›</text>
					</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup border backgroundColor="#1e293b" width={12}>
								<Menu.RadioGroup bind:value={theme}>
									{#each ["Light", "Dark"] as value (value)}
										<Menu.RadioItem {value} render={row}>
											<text>{theme === value ? "•" : " "} {value}</text>
										</Menu.RadioItem>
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
