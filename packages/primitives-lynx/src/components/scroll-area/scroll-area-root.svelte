<!--
  @component
  Groups all parts of the scroll area. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ScrollAreaStore } from "@sohedra/primitives-core/scroll-area";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import type { ScrollAreaRootProps } from "./scroll-area-types.js";

	// 1. Props
	let { overflowEdgeThreshold, ref = $bindable(null), ...rest }: ScrollAreaRootProps = $props();
	const uid = $props.id();

	// 2. Store and context
	const scrollArea = new ScrollAreaStore<LynxTypes>(() => ({ overflowEdgeThreshold }), {
		rootId: sohedraId(uid),
		platform: lynxPlatform,
	});
	scrollArea.connect();
	ScrollAreaRootContext.set(scrollArea);
</script>

<Part bind:ref state={scrollArea.state} attrs={scrollAreaStateMapping} user={rest} />
