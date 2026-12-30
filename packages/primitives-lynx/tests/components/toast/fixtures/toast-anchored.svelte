<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		DirectionProvider,
		keepPage,
		Toast,
		type ToastManager,
		type ToastPositionerProps,
	} from "../../../../src/index.js";
	import ToastAnchoredList from "./toast-anchored-list.svelte";

	let {
		manager,
		onButton,
		positioner = {},
	}: {
		manager: ToastManager;
		/** Hands the button to the app's code, which adds the toast. */
		onButton: (button: LynxElement) => void;
		positioner?: Partial<ToastPositionerProps>;
	} = $props();
</script>

<DirectionProvider direction="ltr">
	<scroll-view data-testid="page" onlayoutchange={keepPage}>
		<Toast.Provider toastManager={manager} timeout={0}>
			<Button bind:ref={() => null, (button) => button && onButton(button)} data-testid="copy"
				><text>Copy</text></Button
			>
			<Toast.Portal>
				<Toast.Viewport data-testid="viewport" style="position: absolute; left: 24px; top: 200px">
					<ToastAnchoredList {positioner} />
				</Toast.Viewport>
			</Toast.Portal>
		</Toast.Provider>
	</scroll-view>
</DirectionProvider>
