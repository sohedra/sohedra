<!--
  @component
  Rendered when the image fails to load or when no image is provided. Renders a `<box>` element.
-->
<script lang="ts">
	import { AvatarFallbackStore } from "@sohedra/primitives-core/avatar";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarFallbackProps } from "./avatar-types.js";

	// 1. Props
	let { delay, ref = $bindable(null), ...rest }: AvatarFallbackProps = $props();

	// 2. Store and context
	const fallback = new AvatarFallbackStore(() => ({ delay }), {
		root: AvatarRootContext.get("Avatar.Fallback"),
		scheduler: usePlatform().scheduler,
	});
	fallback.connect();
</script>

{#if fallback.mounted}
	<Part bind:ref state={fallback.state} user={rest} />
{/if}
