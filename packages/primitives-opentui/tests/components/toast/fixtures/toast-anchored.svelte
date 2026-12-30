<!-- A button that says beside itself what it did. -->
<script lang="ts" module>
	import type { ToastManagerPositionerProps } from "../../../../src/index.js";

	export type Place = Omit<ToastManagerPositionerProps, "anchor">;
</script>

<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Button, Toast } from "../../../../src/index.js";
	import ToastAnchoredList from "./toast-anchored-list.svelte";

	let {
		top = 5,
		carried = {},
		own = {},
		hasAnchor = true,
	}: {
		log?: string[];
		/** The button's row. */
		top?: number;
		/** Where the toast says it goes. */
		carried?: Place;
		/** Where its Positioner says it goes. */
		own?: Place;
		hasAnchor?: boolean;
	} = $props();

	const manager = Toast.createToastManager();
	let button: OpenTUIElement | null = $state.raw(null);
	const copy = () => {
		const anchor = hasAnchor ? button : undefined;
		manager.add({ title: "Copied!", positionerProps: { ...carried, anchor } });
	};
</script>

<Toast.Provider toastManager={manager}>
	<Button bind:ref={button} id="copy" position="absolute" {top} left={12} width={9} onPress={copy}
		><text>Copy</text></Button
	>
	<Toast.Portal>
		<Toast.Viewport><ToastAnchoredList {own} /></Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
