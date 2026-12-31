<script lang="ts">
	import { Toggle } from "@sohedra/primitives-opentui/toggle";
	import { ToggleGroup } from "@sohedra/primitives-opentui/toggle-group";
	import { Toolbar } from "@sohedra/primitives-opentui/toolbar";

	import { showFocus } from "../show-focus.js";

	let last = $state("nothing");
</script>

<Toolbar.Root gap={2}>
	<Toolbar.Button onPress={() => (last = "Undo")} {@attach showFocus}>
		<text>Undo</text>
	</Toolbar.Button>
	<ToggleGroup gap={1}>
		{#each ["B", "I"] as style (style)}
			<Toggle value={style} {@attach showFocus}>
				{#snippet children({ state })}
					<text>{state.pressed ? `[${style}]` : ` ${style} `}</text>
				{/snippet}
			</Toggle>
		{/each}
	</ToggleGroup>
	<Toolbar.Input defaultValue="12" width={4} />
	<Toolbar.Link onPress={() => (last = "Help")} {@attach showFocus}><text>Help</text></Toolbar.Link>
</Toolbar.Root>
<text>Pressed: {last}</text>
