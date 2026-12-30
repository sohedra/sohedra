<script lang="ts">
	import { Field, Input, keepPage, Popover } from "../../../../src/index.js";
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Popover.Root>
		<Popover.Trigger data-testid="trigger"><text>Help</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="popup"><text>Your first name</text></Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<Field.Root><Input data-testid="name" /></Field.Root>
	<!-- The app's bar, on which a tap keeps the keyboard open. -->
	<view ignore-focus><Input data-testid="search" /></view>
</scroll-view>
