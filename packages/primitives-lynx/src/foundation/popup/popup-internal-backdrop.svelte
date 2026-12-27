<!--
  @component
  A view over the whole screen below a modal popup: no tap reaches what is under it. It draws nothing.
-->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { attachmentProps } from "../kernel/index.js";
	import { coverSize } from "../portal/index.js";

	let {
		attach,
	}: {
		/** For a popup whose dismissal looks for a tap on it. */
		attach?: ((element: LynxElement) => void | (() => void)) | undefined;
	} = $props();

	const cover = `position: absolute; left: 0; top: 0; ${coverSize()}`;
	const attachment = $derived(attach ? attachmentProps(attach) : undefined);
</script>

<view event-through={false} accessibility-element={false} style={cover} {...attachment}></view>
