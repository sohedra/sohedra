<!-- A fixed toast with every part in a Provider and Viewport with no Portal, which the server renders. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const toast: Toast.Root.ToastObject = {
		id: "static",
		title: "Static title",
		description: "Static description",
		actionProps: { id: "action", children: "Undo" },
	};
</script>

<Toast.Provider>
	<Toast.Viewport data-testid="viewport">
		<Toast.Root {toast} data-testid="root">
			<Toast.Content data-testid="content">
				<Toast.Title data-testid="title" />
				<Toast.Description data-testid="description" />
				<Toast.Close aria-label="close-press" data-testid="close" />
				<Toast.Action data-testid="action" />
			</Toast.Content>
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
