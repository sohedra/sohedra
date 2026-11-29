<!--
  @component
  Displays a user's profile picture, initials, or fallback icon. Renders a `<span>` element.
-->
<script lang="ts">
	import { AvatarStore } from "@sohedra/primitives-core/avatar";

	import { Part } from "../../foundation/kernel/index.js";
	import { avatarStateMapping } from "./avatar-attributes.js";
	import { AvatarRootContext } from "./avatar-context.js";
	import type { AvatarRootProps } from "./avatar-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AvatarRootProps = $props();

	// 2. Store and context
	const avatar = new AvatarStore();
	AvatarRootContext.set(avatar);
</script>

<Part tag="span" bind:ref state={avatar.state} attrs={avatarStateMapping} user={rest} />
