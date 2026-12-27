<script lang="ts">
	import { Toast } from "@sohedra/primitives-opentui/toast";

	const manager = Toast.useToastManager();
	const FOCUS = "#38bdf8";
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} border focusedBorderColor={FOCUS} backgroundColor="#1e293b" paddingLeft={1}>
		<Toast.Title />
		<Toast.Description />
		<Toast.Close alignSelf="flex-start"><text>[Close]</text></Toast.Close>
	</Toast.Root>
{/each}
