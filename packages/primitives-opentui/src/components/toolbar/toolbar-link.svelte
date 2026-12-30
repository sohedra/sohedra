<!--
  @component
  A link in the toolbar, which goes where its `onPress` says. Renders a `<box>` element.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import {
		TOOLBAR_LINK_METADATA,
		type ToolbarRootItemMetadata,
	} from "@sohedra/primitives-core/toolbar";

	import { useButton } from "../../foundation/button/index.js";
	import { attachRovingItem, useRovingFocusItem } from "../../foundation/composite/index.js";
	import { attachmentProps, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarLinkProps } from "./toolbar-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToolbarLinkProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Link");
	const entry = new CollectionItem<OpenTUITypes, ToolbarRootItemMetadata>(
		() => ({ metadata: TOOLBAR_LINK_METADATA }),
		{ collection: root.roving.collection },
	);

	// 3. Shared behaviours
	// The link is an item of the toolbar's roving tab stop, one navigation never skips.
	const roving = useRovingFocusItem({ roving: root.roving, entry }, () => ({
		disabled: false,
		label: undefined,
	}));
	const attachment = attachmentProps(attachRovingItem(roving));
	const button = useButton(() => ({ disabled: false }));
</script>

<Part bind:ref state={root.linkState} {...attachment} user={rest} after={button.after} />
