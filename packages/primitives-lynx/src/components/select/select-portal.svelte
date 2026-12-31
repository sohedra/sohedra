<!--
  @component
  A layer above the page for the popup, in an `<overlay>` at the page's root. Renders a `<view>`
  element.
-->
<script module lang="ts">
	import type { SelectPortalState } from "./select-types.js";

	const STATE: SelectPortalState = {};
</script>

<script lang="ts">
	import { usePortalLayer } from "../../foundation/portal/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectPortalProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectPortalProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Portal");

	// 3. Shared behaviours
	usePortalLayer<SelectPortalState>({
		get mounted() {
			return select.portalMounted;
		},
		props: {
			popup: select.popup,
			get state() {
				return STATE;
			},
			get user() {
				return rest;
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
