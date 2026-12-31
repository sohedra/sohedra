<!-- Two hover triggers inside a Menu.Root whose parent accepts a close but commits `open = false` only `commitDelay` ms later. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuPopupState } from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		onRender,
		onOpenTrigger,
		switchDuration = 200,
		commitDelay = 400,
	}: {
		onRender: (state: MenuPopupState, closeRequested: boolean) => void;
		onOpenTrigger: (id: string | undefined) => void;
		switchDuration?: number;
		commitDelay?: number;
	} = $props();

	let open = $state(false);
	let activeTrigger: string | null = $state(null);
	let closeRequested = false;

	function record(state: MenuPopupState): undefined {
		onRender({ ...state }, closeRequested);
		return undefined;
	}

	const css = $derived(`
    .positioner {
      transition:
        top ${switchDuration}ms linear,
        left ${switchDuration}ms linear,
        transform ${switchDuration}ms linear;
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
  `);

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
	<Menu.Root
		{open}
		triggerId={activeTrigger}
		onOpenChange={(nextOpen, details) => {
			if (nextOpen) {
				onOpenTrigger(details.trigger?.id);
				activeTrigger = details.trigger?.id ?? null;
				open = true;
				return;
			}

			details.cancel();
			closeRequested = true;
			setTimeout(() => (open = false), commitDelay);
		}}
	>
		<Menu.Trigger
			id="trigger-1"
			openOnHover
			delay={0}
			style="position: absolute; top: 20px; left: 20px"
		>
			Trigger 1
		</Menu.Trigger>
		<Menu.Trigger
			id="trigger-2"
			openOnHover
			delay={0}
			style="position: absolute; top: 20px; left: 220px"
		>
			Trigger 2
		</Menu.Trigger>

		<Menu.Portal>
			<Menu.Positioner data-testid="positioner" class="positioner">
				<Menu.Popup data-testid="popup" class="popup" render={popup}>
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</div>
