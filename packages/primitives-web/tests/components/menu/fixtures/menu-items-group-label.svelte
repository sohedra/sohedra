<!--
  The MenuGroupLabel test trees: an open menu whose popup holds a group with a
  Menu.GroupLabel ("Test group", with the given props). `kind` picks the group: a Menu.Group, a
  Menu.RadioGroup, or a Menu.Group rendered as a Menu.RadioGroup.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuGroupLabelProps } from "#lib/components/menu/menu-types.js";

	let {
		kind = "group",
		labelProps = {},
	}: {
		kind?: "group" | "radio-group" | "group-as-radio-group";
		labelProps?: Partial<MenuGroupLabelProps>;
	} = $props();
</script>

{#snippet label()}
	<Menu.GroupLabel {...labelProps}>Test group</Menu.GroupLabel>
{/snippet}

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if kind === "group"}
					<Menu.Group>{@render label()}</Menu.Group>
				{:else if kind === "radio-group"}
					<Menu.RadioGroup>{@render label()}</Menu.RadioGroup>
				{:else}
					<Menu.Group>
						{#snippet render({ props, children })}
							<Menu.RadioGroup {...props}>{@render children?.()}</Menu.RadioGroup>
						{/snippet}
						{@render label()}
					</Menu.Group>
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
