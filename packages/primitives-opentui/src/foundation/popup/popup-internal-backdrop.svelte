<!--
  @component
  A box over the whole screen below a modal popup: no press and no turn of the wheel reaches what is
  under it. It draws nothing.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { attachmentProps, type ElementAttachment } from "../kernel/index.js";

	let {
		attach,
	}: {
		/** For a popup whose dismissal looks for a press on it. */
		attach?: ElementAttachment | undefined;
	} = $props();

	const terminal = useTerminal();
	const attachment = $derived(attach ? attachmentProps(attach) : undefined);
</script>

<box
	position="absolute"
	left={0}
	top={0}
	width={terminal.width}
	height={terminal.height}
	{...attachment}
></box>
