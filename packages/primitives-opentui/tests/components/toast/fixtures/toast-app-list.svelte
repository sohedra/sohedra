<!-- Every toast of the provider around it. -->
<script lang="ts">
	import { Toast, type ToastRootProps } from "../../../../src/index.js";

	let { log, toast: props }: { log: string[]; toast: Partial<ToastRootProps> } = $props();

	export const manager = Toast.useToastManager<{ size: number }>();
	const wordsOf = (type: string | undefined, updateKey: number | undefined) =>
		[type, updateKey ? `x${updateKey}` : ""].filter(Boolean).join(" ") || "-";
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {...props} {toast} id={toast.id}>
		{#snippet children({ state })}
			<text id={`${toast.id} kind`}>{wordsOf(state.type, toast.updateKey)}</text>
			{#if state.swiping}<text id={`${toast.id} drag`}>{state.swipeDirection}</text>{/if}
			<Toast.Content id={`${toast.id} content`}>
				<Toast.Title id={`${toast.id} title`} />
				<Toast.Description id={`${toast.id} description`} />
				<box flexDirection="row" gap={1}>
					<Toast.Action id={`${toast.id} action`} />
					<Toast.Close id={`${toast.id} close`} onPress={() => void log.push(`close ${toast.id}`)}>
						<text>x</text>
					</Toast.Close>
				</box>
			</Toast.Content>
		{/snippet}
	</Toast.Root>
{/each}
