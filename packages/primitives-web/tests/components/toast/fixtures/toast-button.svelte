<!-- The button that adds a toast with a title, a description and an action. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const { add } = Toast.useToastManager();
</script>

<button
	type="button"
	onclick={() =>
		add({
			title: "title",
			description: "description",
			actionProps: { id: "action", children: "action" },
		})
	}
>
	add
</button>
