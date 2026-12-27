<!--
  @component
  A box over the whole screen below a modal popup: no press and no turn of the wheel reaches what is
  under it. It draws nothing. With a `cutout`, it is the four boxes around that element.
-->
<script lang="ts">
	import type { Renderable } from "@opentui/core";
	import { useTerminal } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { attachmentProps, type ElementAttachment } from "../kernel/index.js";

	let {
		attach,
		cutout = null,
	}: {
		/** For a popup whose dismissal looks for a press on it. */
		attach?: ElementAttachment | undefined;
		/** What still takes the mouse: the menubar of an open menu. */
		cutout?: OpenTUIElement | null | undefined;
	} = $props();

	const terminal = useTerminal();
	const attachment = $derived(attach ? attachmentProps(attach) : undefined);
	const boxes = $derived.by(() => {
		const { width, height } = terminal;
		const whole = { left: 0, top: 0, width, height };
		if (!cutout) return [whole];
		// Boundary: an attached element is a box, which has its renderable.
		const hole = cutout.renderable as Renderable;
		const [right, bottom] = [hole.x + hole.width, hole.y + hole.height];
		return [
			{ ...whole, height: hole.y },
			{ ...whole, top: bottom, height: height - bottom },
			{ left: 0, top: hole.y, width: hole.x, height: hole.height },
			{ left: right, top: hole.y, width: width - right, height: hole.height },
		].filter((box) => box.width > 0 && box.height > 0);
	});
</script>

{#each boxes as box, index (index)}
	<box position="absolute" {...box} {...attachment}></box>
{/each}
