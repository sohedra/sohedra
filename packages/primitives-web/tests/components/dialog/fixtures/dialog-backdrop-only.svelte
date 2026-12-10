<!-- The `role="presentation"` tree: an open (modal) Dialog.Root holding only a Backdrop. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
</script>

<Dialog.Root open>
	<Dialog.Backdrop data-testid="backdrop" />
</Dialog.Root>
