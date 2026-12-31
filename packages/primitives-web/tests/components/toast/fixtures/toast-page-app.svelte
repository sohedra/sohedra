<!-- The page of toast-page: a button that adds a toast and one that adds a toast anchored to itself. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { priority = "low" }: { priority?: "low" | "high" } = $props();

	let anchor: HTMLButtonElement | null = $state(null);
	const { add } = Toast.useToastManager();

	function attachAnchor(node: HTMLButtonElement) {
		anchor = node;
		return () => {
			anchor = null;
		};
	}
</script>

<main>
	<button
		type="button"
		onclick={() =>
			add({
				title: "Saved",
				description: "Your changes were saved.",
				priority,
				actionProps: { children: "Undo" },
			})
		}
	>
		Save
	</button>
	<button
		type="button"
		{@attach attachAnchor}
		onclick={() => add({ title: "Copied", positionerProps: { anchor } })}
	>
		Copy link
	</button>
</main>
