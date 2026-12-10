<!--
  An avatar whose image `src` (a data URI) the test has the browser decode first, rendered on the
  server and hydrated: the demo's source comes from its buttons, which the server can't press.
-->
<script lang="ts">
	import { Avatar } from "#lib/components/avatar/index.js";

	let { keepMounted = false, src }: { keepMounted?: boolean; src: string } = $props();
</script>

<Avatar.Root>
	<Avatar.Image data-testid="image" {keepMounted} {src} alt="Jane Doe" />
	<Avatar.Fallback>JD</Avatar.Fallback>
</Avatar.Root>
