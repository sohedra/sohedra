<!--
  A Form whose `<form>` gets a submit listener before Form's blocker attaches, an order the demo
  can't set; with a submit button and a probe that hands `onStore` Form's store.
-->
<script lang="ts">
	import type { FormView } from "@sohedra/primitives-core/foundation/form";
	import { createAttachmentKey, type Attachment } from "svelte/attachments";

	import { Form } from "#lib/components/form/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import FormContextProbe from "./form-context-probe.svelte";

	let {
		enhance,
		onFormSubmit,
		onStore,
	}: {
		enhance: (event: SubmitEvent) => void;
		onFormSubmit?: Form.Props["onFormSubmit"];
		onStore: (store: FormView<WebTypes>) => void;
	} = $props();

	// First in the spread: Svelte attaches a spread's attachments in key order.
	const ENHANCE = createAttachmentKey();

	const attachEnhance: Attachment<HTMLFormElement> = (form) => {
		form.addEventListener("submit", enhance);
		return () => form.removeEventListener("submit", enhance);
	};
</script>

<Form {onFormSubmit}>
	{#snippet render({ props, children })}
		<form {...{ [ENHANCE]: attachEnhance, ...props }}>{@render children?.()}</form>
	{/snippet}
	<FormContextProbe {onStore} />
	<button type="submit">Submit</button>
</Form>
