<!-- An avatar as a page renders it: an image of Ada Lovelace (`src`) with a text fallback, "AL". -->
<script lang="ts">
	import { Avatar } from "#lib/components/avatar/index.js";

	let { src }: { src?: string } = $props();
</script>

<Avatar.Root>
	<Avatar.Image {src} alt="Ada Lovelace" width="40" height="40" />
	<Avatar.Fallback>AL</Avatar.Fallback>
</Avatar.Root>
