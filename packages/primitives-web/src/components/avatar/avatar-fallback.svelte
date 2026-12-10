<!--
  @component
  Rendered when the image fails to load or when no image is provided. Renders a `<span>` element.
-->
<script lang="ts">
	import { AvatarFallbackStore } from "@sohedra/primitives-core/avatar";

	import { Part, webScheduler } from "../../foundation/kernel/index.js";
	import { avatarStateMapping } from "./avatar-attributes.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarFallbackProps } from "./avatar-types.js";

	// 1. Props
	let { delay, ref = $bindable(null), ...rest }: AvatarFallbackProps = $props();

	// 2. Store and context
	const fallback = new AvatarFallbackStore(() => ({ delay }), {
		root: AvatarRootContext.get("Avatar.Fallback"),
		scheduler: webScheduler,
	});
	fallback.connect();
</script>

{#if fallback.mounted}
	<Part tag="span" bind:ref state={fallback.state} attrs={avatarStateMapping} user={rest} />
{/if}
