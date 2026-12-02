<!--
  @component
  A title that labels the toast. Renders an `<h2>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import { useToastLabel } from "./toast-label.svelte.js";
	import ToastText from "./toast-text.svelte";
	import type { ToastTitleProps, ToastTitleState } from "./toast-types.js";

	// 1. Props
	let { id, ref = $bindable(null), children, ...rest }: ToastTitleProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Title");

	// 3. Shared behaviours
	// Shows its children or the toast's title, and names the toast while it shows something.
	const label = useToastLabel(
		root,
		() => ({ id, hasChildren: children !== undefined, render: rest.render }),
		{ part: "title", defaultId: sohedraId(uid) },
	);
</script>

{#snippet body(args: { state: ToastTitleState })}
	{#if children}{@render children(args)}{:else}<ToastText value={label.value} />{/if}
{/snippet}

{#if label.shouldRender}
	<Part tag="h2" bind:ref state={root.titleState} {...label.props} {body} user={rest} />
{/if}
