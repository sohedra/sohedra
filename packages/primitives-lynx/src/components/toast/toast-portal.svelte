<!--
  @component
  Draws the viewport in a layer above the page, which keeps its taps, its keyboard and Back. Renders a
  `<view>` element.
-->
<script lang="ts">
	import { keyboard, systemInfo } from "@sohedra/svelte-lynx";

	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { ToastProviderContext } from "./toast-context.js";
	import type { ToastPortalProps, ToastPortalState } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastPortalProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Portal");

	// 3. Shared behaviours
	const state: ToastPortalState = {};
	usePortalLayer<ToastPortalState>({
		mounted: true,
		props: {
			// The layer is there only while there are toasts, and is never asked to close.
			popup: {
				get mounted() {
					return !provider.isEmpty;
				},
				open: false,
			},
			state,
			get user() {
				return rest;
			},
			isPassive: true,
			// A dialog's window is then above the toasts.
			get isInPage() {
				return systemInfo.platform === "Android" && keyboard.current.open;
			},
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			},
		},
	});
</script>
