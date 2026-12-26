<!-- An avatar around a part of its own. -->
<script lang="ts">
	import { Avatar } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part }: ConformanceWrapperProps = $props();
</script>

<Avatar.Root>{@render part()}</Avatar.Root>
