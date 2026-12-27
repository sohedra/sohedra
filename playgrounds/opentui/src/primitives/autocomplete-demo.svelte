<script lang="ts">
	import { Autocomplete } from "@sohedra/primitives-opentui/autocomplete";

	const tags = ["accessibility", "bug", "component", "docs", "feature", "fix", "test"];
</script>

<Autocomplete.Root items={tags} mode="both">
	<box border width={24}>
		<Autocomplete.Input placeholder="Type a tag" />
	</box>
	<Autocomplete.Portal>
		<Autocomplete.Positioner align="start" sideOffset={1}>
			<Autocomplete.Popup border backgroundColor="#1e293b" width={24}>
				<Autocomplete.List>
					<Autocomplete.Collection>
						{#snippet children(name)}
							<Autocomplete.Item value={name}>
								{#snippet render({ props, state, children })}
									<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
										{@render children?.()}
									</box>
								{/snippet}
								<text>{name}</text>
							</Autocomplete.Item>
						{/snippet}
					</Autocomplete.Collection>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>
