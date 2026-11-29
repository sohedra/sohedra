<!--
  @component
  A heading that labels the dialog. Renders an `<h2>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogTitleProps } from "./dialog-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: DialogTitleProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Title");

	// 3. Shared behaviours
	// The popup's `aria-labelledby` names this id while the element is in the document, and from the
	// server render on.
	const claimed = useClaimedId(dialog.titleId, () => ({ id }), { defaultId: sohedraId(uid) });
</script>

<Part tag="h2" bind:ref state={dialog.titleState} {...claimed.props} user={rest} />
