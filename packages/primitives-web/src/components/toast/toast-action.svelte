<!--
  @component
  Performs an action when clicked. Renders a `<button>` element.
-->
<script lang="ts">
	import { useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import { useToastRenderedContent } from "./toast-rendered-content.svelte.js";
	import ToastText from "./toast-text.svelte";
	import type {
		ToastActionButtonProps,
		ToastActionProps,
		ToastActionState,
	} from "./toast-types.js";

	// 1. Props
	let {
		disabled = false,
		nativeButton = true,
		ref = $bindable(null),
		children,
		...rest
	}: ToastActionProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Action");

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: disabled ?? false, native: nativeButton }));
	// The toast's action props win over the part's own and the user's, and their `children` is
	// the content.
	const actionProps = $derived((root.toast.actionProps ?? {}) as ToastActionButtonProps);
	const actionContent = $derived(actionProps.children);
	const ownActionProps = $derived.by(() => {
		const { children: _children, ...others } = actionProps;
		return others;
	});
	const hasActionContent = $derived(actionContent != null && actionContent !== "");
	const content = useToastRenderedContent(() => ({
		hasContent: hasActionContent || children !== undefined,
		render: rest.render,
	}));
</script>

{#snippet body(args: { state: ToastActionState })}
	{#if hasActionContent}
		<ToastText value={actionContent} />
	{:else}
		{@render children?.(args)}
	{/if}
{/snippet}

{#if content.shouldRender}
	<Part
		tag="button"
		bind:ref
		state={root.actionState}
		{...content.props}
		{body}
		user={rest}
		after={[ownActionProps, button.after]}
	/>
{/if}
