<!-- A Provider in a boundary whose timeout update suspends forever, so it never commits. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import PartAddButton from "./toast-add-button.svelte";
	import SuspendingChild from "./toast-suspending-child.svelte";

	let { onClose, onSuspendedRender }: { onClose: () => void; onSuspendedRender: () => void } =
		$props();

	let timeout = $state(5000);
	let suspend = $state(false);
</script>

<button
	type="button"
	onclick={() => {
		timeout = 1000;
		suspend = true;
	}}
>
	Start suspended update
</button>
<svelte:boundary>
	<Toast.Provider {timeout}>
		{#if suspend}
			<SuspendingChild onRender={onSuspendedRender} />
		{/if}
		<PartAddButton options={{ title: "Toast", onClose }} />
	</Toast.Provider>
	{#snippet pending()}Loading{/snippet}
</svelte:boundary>
