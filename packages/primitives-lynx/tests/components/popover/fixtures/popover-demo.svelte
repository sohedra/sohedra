<!--
  A page with a popover holding an arrow, on `side`, and a popover nested in it, and an area outside
  both. The state line reads both popovers' `open`.
-->
<script lang="ts">
	import type { Side } from "@sohedra/primitives-core/foundation/position";

	import { keepPage, keepScroll, Popover } from "../../../../src/index.js";

	let {
		side,
		onOpenChange,
	}: { side?: Side; onOpenChange?: (open: boolean, details: { reason: string }) => void } =
		$props();

	let outer = $state(false);
	let inner = $state(false);
</script>

<scroll-view
	data-testid="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<text data-testid="state"
		>outer {outer ? "open" : "closed"}, inner {inner ? "open" : "closed"}</text
	>

	<Popover.Root bind:open={outer} {onOpenChange}>
		<Popover.Trigger data-testid="outer-trigger"><text>Open the popover</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner data-testid="outer-positioner" {side}>
				<Popover.Popup>
					<Popover.Arrow data-testid="outer-arrow" />
					<text>Outer popover</text>
					<Popover.Root bind:open={inner}>
						<Popover.Trigger data-testid="inner-trigger"
							><text>Open the nested one</text></Popover.Trigger
						>
						<Popover.Portal>
							<Popover.Positioner side="right">
								<Popover.Popup>
									<view data-testid="inner-content"><text>Nested popover</text></view>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>

	<view data-testid="outside"><text>Outside</text></view>
</scroll-view>
