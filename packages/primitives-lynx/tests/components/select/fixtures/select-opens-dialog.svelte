<script lang="ts">
	import { Dialog } from "../../../../src/index.js";
	import type { SelectPageProps } from "../../../kit/kit-select.js";
	import SelectPage from "./select-page.svelte";

	let props: SelectPageProps = $props();

	const options = [
		{ value: "red", label: "Red" },
		{ value: "own", label: "Other…" },
	];
	let isAsking = $state(false);
</script>

<SelectPage {options} onItemTap={(value) => (isAsking = value === "own")} {...props} />
<Dialog.Root bind:open={isAsking}>
	<Dialog.Portal>
		<Dialog.Backdrop class="shade" />
		<Dialog.Popup class="dialog" data-testid="dialog">
			<Dialog.Title><text>Your color</text></Dialog.Title>
			<Dialog.Close data-testid="done"><text>Done</text></Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global {
		.shade {
			background-color: rgba(0, 0, 0, 0.4);
		}
		.dialog {
			padding: 24px;
			border-radius: 16px;
			background-color: white;
		}
	}
</style>
