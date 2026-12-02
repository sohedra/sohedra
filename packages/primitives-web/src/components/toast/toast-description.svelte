<!--
  @component
  A description that describes the toast. Can be used as the default message for the toast when
  no title is provided. Renders a `<p>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { ToastRootContext } from "./toast-context.js";
	import { useToastLabel } from "./toast-label.svelte.js";
	import ToastText from "./toast-text.svelte";
	import type { ToastDescriptionProps, ToastDescriptionState } from "./toast-types.js";

	// 1. Props
	let { id, ref = $bindable(null), children, ...rest }: ToastDescriptionProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const root = ToastRootContext.get("Toast.Description");

	// 3. Shared behaviours
	// Shows its children or the toast's description, and describes the toast while it shows
	// something.
	const label = useToastLabel(
		root,
		() => ({ id, hasChildren: children !== undefined, render: rest.render }),
		{ part: "description", defaultId: sohedraId(uid) },
	);
</script>

{#snippet body(args: { state: ToastDescriptionState })}
	{#if children}{@render children(args)}{:else}<ToastText value={label.value} />{/if}
{/snippet}

{#if label.shouldRender}
	<Part tag="p" bind:ref state={root.descriptionState} {...label.props} {body} user={rest} />
{/if}
