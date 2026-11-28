<!--
  A Form whose `<form>` gets a bubbling `submit` listener before Form's blocker attaches: its
  attachment key comes first in the spread, and Svelte attaches a spread's attachments in key
  order. The form holds a submit button and a probe that hands `onStore` Form's store.
-->
<script lang="ts">
	import type { FormView as FormContextValue } from "@sohedra/primitives-core/foundation/form";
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
		onStore: (store: FormContextValue<WebTypes>) => void;
	} = $props();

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
