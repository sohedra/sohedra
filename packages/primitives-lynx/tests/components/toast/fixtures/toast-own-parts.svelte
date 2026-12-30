<script lang="ts">
	import { Button, Toast, type ToastObject } from "../../../../src/index.js";

	let {
		toast,
		log = [],
		isCloseOff = false,
	}: { toast: Partial<ToastObject<object>>; log?: string[]; isCloseOff?: boolean } = $props();

	const shown = $derived({ id: "mail", ...toast });
</script>

<scroll-view data-testid="page">
	<Toast.Provider timeout={0}>
		<Toast.Viewport>
			<Toast.Root toast={shown} data-testid="toast">
				{#snippet children({ state })}
					<text data-testid="type">{state.type ?? "plain"}</text>
					<Toast.Title data-testid="title" />
					<Toast.Description data-testid="description" />
					<Toast.Action data-testid="action" />
					<Toast.Title>
						{#snippet render({ props, children })}
							<text {...props} data-testid="own title">{@render children?.()}</text>
						{/snippet}
					</Toast.Title>
					<Toast.Description data-testid="own description">Always here</Toast.Description>
					<Toast.Action data-testid="own action" ontap={() => void log.push("own action")}
						><text>Reply</text></Toast.Action
					>
					<Toast.Close disabled={isCloseOff} ontap={() => void log.push("close")}>
						{#snippet render({ props })}
							<Button {...props} data-testid="close"><text>Done</text></Button>
						{/snippet}
					</Toast.Close>
				{/snippet}
			</Toast.Root>
		</Toast.Viewport>
	</Toast.Provider>
</scroll-view>
