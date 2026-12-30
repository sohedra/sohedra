<script lang="ts">
	import { Button } from "@sohedra/primitives-opentui/button";
	import { Field } from "@sohedra/primitives-opentui/field";
	import { Fieldset } from "@sohedra/primitives-opentui/fieldset";
	import { Form } from "@sohedra/primitives-opentui/form";
	import { Input } from "@sohedra/primitives-opentui/input";
	import { Switch } from "@sohedra/primitives-opentui/switch";

	import { showFocus } from "../show-focus.js";

	let sent = $state("");
	let wantsInvoice = $state(false);
	const isAddress = (value: unknown) => (String(value).includes("@") ? null : "That is no address");
</script>

<Form gap={1} onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="name">
		<Field.Label><text>Name</text></Field.Label>
		<Input width={24} required placeholder="Ada" />
		<Field.Error fg="red" match="valueMissing">Enter your name</Field.Error>
	</Field.Root>
	<Field.Root name="email" validate={isAddress}>
		<Field.Label><text>Email</text></Field.Label>
		<Input width={24} />
		<Field.Error fg="red" />
	</Field.Root>
	<Field.Root name="invoice">
		<Field.Label flexDirection="row" gap={1}>
			<Switch.Root bind:checked={wantsInvoice} {@attach showFocus}>
				{#snippet children({ state })}<text>{state.checked ? "[x]" : "[ ]"}</text>{/snippet}
			</Switch.Root>
			<text>I need an invoice</text>
		</Field.Label>
	</Field.Root>
	<Fieldset.Root disabled={!wantsInvoice} border width={28}>
		{#snippet children({ state })}
			<Fieldset.Legend>
				<text fg={state.disabled ? "#777777" : "#ffffff"}
					>Invoice{state.disabled ? ", off" : ""}</text
				>
			</Fieldset.Legend>
			<Field.Root name="company">
				<Input width={24} placeholder="Company" />
			</Field.Root>
		{/snippet}
	</Fieldset.Root>
	<Field.Root name="terms">
		<Field.Label flexDirection="row" gap={1}>
			<Switch.Root required {@attach showFocus}>
				{#snippet children({ state })}<text>{state.checked ? "[x]" : "[ ]"}</text>{/snippet}
			</Switch.Root>
			<text>I accept the terms</text>
		</Field.Label>
		<Field.Error fg="red" match="valueMissing">Accept the terms to go on</Field.Error>
	</Field.Root>
	<box flexDirection="row" gap={2}>
		<Button type="submit" {@attach showFocus}><text>Send</text></Button>
		<Button type="reset" {@attach showFocus}><text>Clear</text></Button>
	</box>
</Form>
<text>{sent || "Nothing sent"}</text>
