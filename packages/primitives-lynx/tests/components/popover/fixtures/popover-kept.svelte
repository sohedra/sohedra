<!-- A popover with another in it that stays mounted once it closes, and what is open. -->
<script lang="ts">
	import { Popover } from "../../../../src/index.js";

	let lower = $state(false);
	let upper = $state(false);
</script>

<scroll-view>
	<text data-testid="kept-state"
		>lower {lower ? "open" : "closed"}, upper {upper ? "open" : "closed"}</text
	>
	<Popover.Root bind:open={lower}>
		<Popover.Trigger data-testid="lower-trigger"><text>Lower</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup>
					<Popover.Root
						bind:open={upper}
						onOpenChange={(open, details) => {
							if (!open) details.preventUnmountOnClose();
						}}
					>
						<Popover.Trigger data-testid="upper-trigger"><text>Upper</text></Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner>
								<Popover.Popup data-testid="upper"><text>Kept</text></Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</scroll-view>
