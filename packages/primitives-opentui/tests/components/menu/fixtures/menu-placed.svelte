<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		DirectionProvider,
		Menu,
		type MenuPositionerProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		left = 16,
		top = 4,
		width = 6,
		direction = "ltr",
		positioner = {},
		arrow = false,
		anchored = false,
	}: {
		log?: string[];
		left?: number;
		top?: number;
		/** The trigger's width. */
		width?: number;
		direction?: TextDirection;
		positioner?: Partial<MenuPositionerProps>;
		arrow?: boolean;
		/** Whether the popup is placed against the summary at 2, 1 instead of its trigger. */
		anchored?: boolean;
	} = $props();

	let summary: OpenTUIElement | null = $state.raw(null);
</script>

<box width="100%" height="100%">
	<box bind:this={summary} position="absolute" left={2} top={1}><text>Summary</text></box>
	<DirectionProvider {direction}>
		<Menu.Root>
			<Menu.Trigger id="trigger" position="absolute" {left} {top} {width} height={1}>
				<text>Sort</text>
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner anchor={anchored ? summary : undefined} {...positioner}>
					{#snippet children({ state })}
						<Menu.Popup id="popup" width={8}>
							<text id="place">{state.side}</text>
							<Menu.Item><text>name</text></Menu.Item>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger id="item more"><text>more</text></Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup id="popup more" width={6}>
											<Menu.Item><text>date</text></Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
							{#if arrow}
								<Menu.Arrow id="arrow" width={1} height={1}>
									{#snippet children({ state: at })}
										<text>{at.uncentered ? "x" : "^"}</text>
									{/snippet}
								</Menu.Arrow>
							{/if}
						</Menu.Popup>
					{/snippet}
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</DirectionProvider>
</box>
