<!--
  @component
  Performs an action when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { useButton } from "../../foundation/button/index.js";
	import { attachmentProps, Part, type Props } from "../../foundation/kernel/index.js";
	import { ToastRootContext, ToastSwipeContext } from "./toast-context.js";
	import ToastText from "./toast-text.svelte";
	import type {
		ToastActionButtonProps,
		ToastActionProps,
		ToastActionState,
	} from "./toast-types.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), children, ...rest }: ToastActionProps = $props();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Action");
	const swipe = attachmentProps(ToastSwipeContext.get("Toast.Action").ignore);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	// The toast's action props win over the part's own and the user's, and their `children` is the
	// content.
	const actionProps = $derived((root.toast.actionProps ?? {}) as ToastActionButtonProps);
	const actionContent = $derived(actionProps.children);
	const hasActionContent = $derived(actionContent != null && actionContent !== "");
	const ownActionProps = $derived.by(() => {
		const { children: _children, ...others } = actionProps;
		return others as Props;
	});
	// Nothing to show renders nothing, unless a `render` snippet shows something of its own.
	const isShown = $derived(hasActionContent || children !== undefined || rest.render !== undefined);
</script>

{#snippet body(args: { state: ToastActionState })}
	{#if hasActionContent}
		<ToastText value={actionContent} />
	{:else}
		{@render children?.(args)}
	{/if}
{/snippet}

{#if isShown}
	<Part
		bind:ref
		state={root.actionState}
		{body}
		{...swipe}
		user={rest}
		after={[ownActionProps, button.after]}
	/>
{/if}
