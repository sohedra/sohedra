<!-- An initially open handle-backed Root without parts, then its detached trigger; the server render makes its own handle. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle = Dialog.createHandle() }: { handle?: DialogHandle } = $props();
</script>

<Dialog.Root {handle} defaultOpen defaultTriggerId="trigger" /><Dialog.Trigger
	{handle}
	id="trigger"
>
	Trigger
</Dialog.Trigger>
