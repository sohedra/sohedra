<!-- A Toast.Action in a fixed toast's Root through a `<button>` render snippet; `variant` picks what the snippet places. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		toast,
		variant,
	}: { toast: Toast.Root.ToastObject; variant: "content" | "childless" | "childless-testid" } =
		$props();
</script>

{#snippet withContent({ props }: RenderSnippetProps<Toast.Action.State>)}
	<button type="button" {...props}>render prop action</button>
{/snippet}

{#snippet childless({ props, children }: RenderSnippetProps<Toast.Action.State>)}
	<button type="button" {...props}>{@render children?.()}</button>
{/snippet}

{#snippet childlessTestId({ props, children }: RenderSnippetProps<Toast.Action.State>)}
	<button type="button" data-testid="action-render" {...props}>{@render children?.()}</button>
{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast}>
			<Toast.Action
				render={
					variant === "content"
						? withContent
						: variant === "childless"
							? childless
							: childlessTestId
				}
			/>
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
