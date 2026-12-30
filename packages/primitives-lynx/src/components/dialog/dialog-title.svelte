<!--
  @component
  A heading that labels the dialog. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogTitleProps } from "./dialog-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: DialogTitleProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Title");

	// 4. Own wiring
	// The dialog's title id names this part while it is mounted.
	$effect(() => dialog.titleId.claim({}, id));
</script>

<Part
	bind:ref
	state={dialog.titleState}
	{id}
	accessibility-heading={true}
	accessibility-traits="header"
	user={rest}
/>
