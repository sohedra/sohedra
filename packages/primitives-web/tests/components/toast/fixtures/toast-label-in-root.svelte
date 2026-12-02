<!-- A Toast.Title or Toast.Description in a Root; `variant` picks its children or render snippet. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		part,
		toast = { id: "test" },
		variant = "none",
		partProps = {},
	}: {
		part: "title" | "description";
		toast?: Toast.Root.ToastObject;
		variant?:
			| "zero-child"
			| "render-content"
			| "render-fn"
			| "render-childless"
			| "render-childless-testid"
			| "render-none"
			| "none";
		partProps?: Record<string, unknown>;
	} = $props();

	const Part = $derived(part === "title" ? Toast.Title : Toast.Description);

	const render = $derived(
		variant === "render-content"
			? renderContent
			: variant === "render-fn"
				? renderFn
				: variant === "render-childless"
					? renderChildless
					: variant === "render-childless-testid"
						? renderChildlessTestId
						: variant === "render-none"
							? renderNone
							: undefined,
	);
</script>

{#snippet zero()}{0}{/snippet}

{#snippet renderContent({ props }: RenderSnippetProps<Toast.Title.State>)}
	<div {...props}>render prop content</div>
{/snippet}

{#snippet renderFn({ props }: RenderSnippetProps<Toast.Title.State>)}
	<div {...props}>render fn</div>
{/snippet}

{#snippet renderChildless({ props, children }: RenderSnippetProps<Toast.Title.State>)}
	<div {...props}>{@render children?.()}</div>
{/snippet}

{#snippet renderChildlessTestId({ props, children }: RenderSnippetProps<Toast.Title.State>)}
	<div data-testid="part-render" {...props}>{@render children?.()}</div>
{/snippet}

{#snippet renderNone(_args: RenderSnippetProps<Toast.Title.State>)}{/snippet}

<Toast.Provider>
	<Toast.Viewport>
		<Toast.Root {toast} data-testid="root">
			<Part {...partProps} {render} children={variant === "zero-child" ? zero : undefined} />
		</Toast.Root>
	</Toast.Viewport>
</Toast.Provider>
