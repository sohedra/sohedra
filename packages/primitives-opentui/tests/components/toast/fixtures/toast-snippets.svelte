<!-- Snippets an app gives a toast, and a toast whose parts say what they show. -->
<script lang="ts" module>
	import { Button, Toast } from "../../../../src/index.js";

	export { key, loud };
</script>

<script lang="ts">
	let {
		log = [],
		disabled = false,
		action,
	}: {
		log?: string[];
		/** Whether its buttons are. */
		disabled?: boolean;
		/** What the toast says its Action shows. */
		action?: string;
	} = $props();

	const toast = $derived({
		id: "a",
		type: "success",
		title: "Saved",
		actionProps: { children: action },
	});
</script>

{#snippet loud()}<b>LOUD</b>{/snippet}
{#snippet key()}<text>Undo u</text>{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast} id="toast">
			<Toast.Title id="title">
				{#snippet children({ state })}{state.type}: {toast.title}{/snippet}
			</Toast.Title>
			<Toast.Description id="description">
				{#snippet render({ props, state })}<text {...props}>{state.type}</text>{/snippet}
			</Toast.Description>
			<Toast.Action id="action" {disabled} onPress={() => void log.push("action")}>
				{#snippet children({ state })}<text>Retry {state.type}</text>{/snippet}
			</Toast.Action>
			<Toast.Close id="close" {disabled} onPress={() => void log.push("close")}>
				<text>x</text>
			</Toast.Close>
		</Toast.Root>
	</Toast.Viewport>
	<Button id="page"><text>Page</text></Button>
</Toast.Provider>
