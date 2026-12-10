<!-- A fixed toast whose Title and Description show their own children, the toast's, or unmount. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const toast: Toast.Root.ToastObject = {
		id: "test",
		title: "Toast title",
		description: "Toast description",
	};

	let mode = $state<"fallback" | "explicit" | "none" | "restored">("fallback");
	const showLabels = $derived(mode !== "none");
	const explicit = $derived(mode === "explicit");
</script>

{#snippet explicitTitle()}Explicit title{/snippet}
{#snippet explicitDescription()}Explicit description{/snippet}

<Toast.Provider>
	<button type="button" onclick={() => (mode = "explicit")}>explicit</button>
	<button type="button" onclick={() => (mode = "none")}>none</button>
	<button type="button" onclick={() => (mode = "restored")}>restore</button>
	<Toast.Viewport>
		<Toast.Root {toast} data-testid="root">
			{#if showLabels}
				<Toast.Title data-testid="title" children={explicit ? explicitTitle : undefined} />
				<Toast.Description
					data-testid="description"
					children={explicit ? explicitDescription : undefined}
				/>
			{/if}
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
