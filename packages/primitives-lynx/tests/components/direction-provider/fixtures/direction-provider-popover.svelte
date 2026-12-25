<!-- A page with a DirectionProvider of `direction` around a popover placed on its inline end. -->
<script lang="ts">
	import {
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/components/direction-provider/index.js";
	import { keepPage, keepScroll, Popover } from "../../../../src/index.js";

	let { direction }: { direction?: TextDirection } = $props();
</script>

<scroll-view
	data-testid="page"
	scroll-orientation="vertical"
	onlayoutchange={keepPage}
	onscroll={keepScroll}
	onscrollend={keepScroll}
>
	<DirectionProvider {direction}>
		<Popover.Root>
			<Popover.Trigger data-testid="trigger"><text>Open the popover</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner data-testid="positioner" side="inline-end">
					<Popover.Popup><text>Popover</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</DirectionProvider>
</scroll-view>
