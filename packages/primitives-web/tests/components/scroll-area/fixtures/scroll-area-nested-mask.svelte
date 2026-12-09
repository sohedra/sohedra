<!--
  An area inside another's Content, each viewport faded at its edges by a mask whose `var()`
  fallbacks stand in until the viewport writes its overflow variables: for the server HTML.
-->
<script lang="ts">
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	const maskImage =
		"linear-gradient(to bottom, transparent 0, " +
		"black min(40px, var(--scroll-area-overflow-y-start, 0px)), " +
		"black calc(100% - min(40px, var(--scroll-area-overflow-y-end, 40px))), transparent 100%)";
</script>

<ScrollArea.Root>
	<ScrollArea.Viewport data-testid="outer" style="mask-image: {maskImage}">
		<ScrollArea.Content>
			<ScrollArea.Root>
				<ScrollArea.Viewport data-testid="inner" style="mask-image: {maskImage}">
					<ScrollArea.Content />
				</ScrollArea.Viewport>
			</ScrollArea.Root>
		</ScrollArea.Content>
	</ScrollArea.Viewport>
</ScrollArea.Root>
