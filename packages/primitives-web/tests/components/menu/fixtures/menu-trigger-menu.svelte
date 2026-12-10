<!-- The MenuTrigger test trees: a Menu.Root (props given) with one trigger (props given, rendered as a `<span>` with `renderAs`) holding `triggerText`, and, unless `withPopup` is false, Portal… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuRootProps,
		MenuTriggerProps,
		MenuTriggerState,
	} from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		rootProps = {},
		triggerProps = {},
		triggerText,
		renderAs,
		withPopup = true,
		popupText,
		item,
		beforeButton = false,
	}: {
		rootProps?: Partial<MenuRootProps>;
		triggerProps?: Partial<MenuTriggerProps> & Record<string, unknown>;
		triggerText?: string;
		renderAs?: "span";
		withPopup?: boolean;
		popupText?: string;
		item?: string;
		beforeButton?: boolean;
	} = $props();
</script>

{#snippet span({ props, children }: RenderSnippetProps<MenuTriggerState>)}
	<span {...props}>{@render children?.()}</span>
{/snippet}

<div>
	{#if beforeButton}<button>Before</button>{/if}
	<Menu.Root {...rootProps}>
		<Menu.Trigger render={renderAs === "span" ? span : undefined} {...triggerProps}
			>{triggerText}</Menu.Trigger
		>
		{#if withPopup}
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup>
						{popupText}
						{#if item !== undefined}<Menu.Item>{item}</Menu.Item>{/if}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		{/if}
	</Menu.Root>
</div>
