<!--
  @component
  A link component. Renders an `<a>` element.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import {
		TOOLBAR_LINK_METADATA,
		type ToolbarLinkState,
		type ToolbarRootItemMetadata,
	} from "@sohedra/primitives-core/toolbar";

	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarLinkProps } from "./toolbar-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToolbarLinkProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Link");
	const entry = new CollectionItem<WebTypes, ToolbarRootItemMetadata>(
		() => ({ metadata: TOOLBAR_LINK_METADATA }),
		{ collection: root.roving.collection },
	);
	const state: ToolbarLinkState = $derived({ orientation: root.orientation });

	// 3. Shared behaviours
	// The link is an item of the toolbar's roving tab stop, one navigation never skips.
	const item = useRovingFocusItem({ roving: root.roving, entry });
</script>

<Part tag="a" bind:ref {state} {...item.props} user={rest} />
