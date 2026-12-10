<!--
  @component
  A paragraph with additional information about the dialog. Renders a `<p>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogDescriptionProps } from "./dialog-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: DialogDescriptionProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Description");

	// 3. Shared behaviours
	// The popup's `aria-describedby` names this id while the element is in the document, and from
	// the server render on.
	const claimed = useClaimedId(dialog.descriptionId, () => ({ id }), {
		defaultId: sohedraId(uid),
	});
</script>

<Part tag="p" bind:ref state={dialog.descriptionState} {...claimed.props} user={rest} />
