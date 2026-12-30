<!--
  @component
  The Backdrop part of every popup: it covers the screen beneath the popup. Renders a `<box>` element. A
  component's own Backdrop file hands over its state and whether the popup is mounted.
-->
<script lang="ts" generics="State extends object">
	import { useTerminal } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part, type PartUserProps, type Props as ElementProps } from "../kernel/index.js";

	interface Props {
		state: State;
		/** Whether the popup is mounted: the backdrop is hidden while it isn't. */
		mounted: boolean;
		/** The backdrop's own props, such as an attachment that hands its element to the store. */
		own?: ElementProps | undefined;
		ref?: OpenTUIElement | null | undefined;
		user: PartUserProps<State>;
	}

	// 1. Props
	let { state, mounted, own, ref = $bindable(null), user }: Props = $props();

	// 4. Own wiring
	const terminal = useTerminal();
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: terminal.height,
	});
</script>

<Part bind:ref {state} {...own} {user} {after} hidden={!mounted} />
