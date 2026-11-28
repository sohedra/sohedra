<!--
  @component
  An error message displayed if the field control fails validation. Renders a `<div>` element.
-->
<script lang="ts">
	import { FieldErrorStore } from "@sohedra/primitives-core/field";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		LabelableContext,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import { Part, useClaimedId, webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { attachPresenceExit } from "../../foundation/presence/index.js";
	import { fieldErrorStateMapping } from "./field-attributes.js";
	import type { FieldErrorProps, FieldErrorState } from "./field-types.js";

	// 1. Props
	let { id, match, ref = $bindable(null), ...rest }: FieldErrorProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const labelable = LabelableContext.getOr(NULL_LABELABLE);
	const error = new FieldErrorStore<WebTypes>(() => ({ match }), {
		field: FieldRootContext.get("Field.Error"),
		platform: webPlatform,
	});
	error.connect();

	// 3. Shared behaviours
	// The control's `aria-describedby` names this id while the element is in the document and the
	// error shows: claimed in effect timing, so it appears after hydration. An empty id describes
	// nothing.
	const message = {
		claim: (_token: object, messageId: string) => labelable.addMessageId(messageId),
	};
	const claimed = useClaimedId(message, () => ({ id, claimed: error.rendered && id !== "" }), {
		defaultId: sohedraId(uid),
	});

	// 4. Own wiring
	const attachExit = attachPresenceExit(error.presence);
</script>

<!-- The message, unless the user gives `children`. -->
{#snippet messageContent(_: { state: FieldErrorState })}
	{#if Array.isArray(error.message)}
		{#if error.message.length > 1}
			<ul>
				{#each error.message as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		{:else}
			{error.message[0]}
		{/if}
	{:else}
		{error.message}
	{/if}
{/snippet}

{#if error.presence.mounted}
	<Part
		tag="div"
		bind:ref
		state={error.state}
		attrs={fieldErrorStateMapping}
		{...claimed.props}
		{@attach attachExit}
		user={rest}
		body={rest.children ? undefined : messageContent}
	/>
{/if}
