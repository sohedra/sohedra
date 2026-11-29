<!-- A toolbar as a page renders it, for the axe checks: buttons, a toggle group, a link, a
	separator and an input. -->
<script lang="ts">
	import { ToggleGroup } from "#lib/components/toggle-group/index.js";
	import { Toggle } from "#lib/components/toggle/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let {
		orientation = "horizontal",
		disabled = false,
	}: { orientation?: "horizontal" | "vertical"; disabled?: boolean } = $props();
</script>

<Toolbar.Root aria-label="Formatting" {orientation} {disabled}>
	<Toolbar.Group aria-label="History">
		<Toolbar.Button>Undo</Toolbar.Button>
		<Toolbar.Button disabled>Redo</Toolbar.Button>
	</Toolbar.Group>
	<Toolbar.Separator />
	<ToggleGroup aria-label="Style" defaultValue={["bold"]} multiple>
		<Toolbar.Button>
			Bold
			{#snippet render({ props, children })}
				<Toggle {...props as Record<string, unknown>} value="bold">{@render children?.()}</Toggle>
			{/snippet}
		</Toolbar.Button>
	</ToggleGroup>
	<Toolbar.Separator />
	<Toolbar.Link href="#help">Help</Toolbar.Link>
	<Toolbar.Input aria-label="Font size" defaultValue="12" />
</Toolbar.Root>
