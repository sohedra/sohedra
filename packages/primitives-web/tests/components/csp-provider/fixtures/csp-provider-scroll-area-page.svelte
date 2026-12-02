<!--
  A page under a Content Security Policy: a CSPProvider with a nonce around a scroll area, which
  renders inline styles of its own; the page fixture's Select renders them in its popup.
-->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { ScrollArea } from "#lib/components/scroll-area/index.js";
</script>

<CSPProvider nonce="abc">
	<ScrollArea.Root style="width: 200px; height: 120px">
		<ScrollArea.Viewport style="width: 100%; height: 100%">
			<ScrollArea.Content><p style="height: 400px; margin: 0">Notes</p></ScrollArea.Content>
		</ScrollArea.Viewport>
		<ScrollArea.Scrollbar><ScrollArea.Thumb /></ScrollArea.Scrollbar>
	</ScrollArea.Root>
</CSPProvider>
