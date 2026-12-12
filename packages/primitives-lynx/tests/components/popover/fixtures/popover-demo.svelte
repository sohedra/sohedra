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
	id="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<text id="state">outer {outer ? "open" : "closed"}, inner {inner ? "open" : "closed"}</text>

	<Popover.Root bind:open={outer} {onOpenChange}>
		<Popover.Trigger id="outer-trigger"><text>Open the popover</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner id="outer-positioner" {side}>
				<Popover.Popup>
					<Popover.Arrow id="outer-arrow" />
					<text>Outer popover</text>
					<Popover.Root bind:open={inner}>
						<Popover.Trigger id="inner-trigger"><text>Open the nested one</text></Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner side="right">
								<Popover.Popup>
									<view id="inner-content"><text>Nested popover</text></view>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>

	<view id="outside"><text>Outside</text></view>
</scroll-view>
