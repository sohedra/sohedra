<!--
  The `renderHoverDetachedTriggers` tree (MenuRoot.detached-triggers.test.tsx): two
  detached hover triggers with a real position transition on the positioner and a real exit
  transition on the popup. `onRender` sees the popup's state each time it changes.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuHandle, MenuPopupState } from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		handle,
		onRender,
	}: {
		handle: MenuHandle<number>;
		onRender: (state: MenuPopupState) => void;
	} = $props();

	const css = `
    .positioner {
      transition:
        top 120ms linear,
        left 120ms linear,
        transform 120ms linear;
    }

    .popup {
      opacity: 1;
      transition: opacity 250ms linear;
    }

    .popup[data-ending-style] {
      opacity: 0;
    }

    .positioner[data-instant],
    .popup[data-instant] {
      transition: none;
    }
  `;

	// Returns no attribute value: it only reads the state, so it re-runs when the state changes.
	function record(state: MenuPopupState): undefined {
		onRender({ ...state });
		return undefined;
	}

	function attachStyle(node: HTMLElement) {
		const style = document.createElement("style");
		style.textContent = css;
		node.append(style);
		return () => style.remove();
	}
</script>

{#snippet popup({ props, state, children }: RenderSnippetProps<MenuPopupState>)}
	<div {...props} data-record={record(state)}>{@render children?.()}</div>
{/snippet}

<div {@attach attachStyle} style="position: relative; width: 400px; height: 200px">
	<Menu.Trigger
		{handle}
		payload={1}
		openOnHover
		delay={0}
		style="position: absolute; top: 20px; left: 20px"
	>
		Trigger 1
	</Menu.Trigger>
	<Menu.Trigger
		{handle}
		payload={2}
		openOnHover
		delay={0}
		style="position: absolute; top: 20px; left: 220px"
	>
		Trigger 2
	</Menu.Trigger>

	<Menu.Root {handle}>
		{#snippet children({ payload })}
			<Menu.Portal>
				<Menu.Positioner data-testid="positioner" class="positioner">
					<Menu.Popup data-testid="popup" class="popup" render={popup}>
						<Menu.Item data-testid="content">{payload}</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		{/snippet}
	</Menu.Root>
</div>
