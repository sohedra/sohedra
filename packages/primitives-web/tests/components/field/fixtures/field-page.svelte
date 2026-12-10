<!--
  Fields as a page renders them: an email field with its label, a default value, a description
  and an error shown from the start, and a switch field named by its label. `disabled` goes to
  every field, `invalid` and `required` to the email field.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	let {
		disabled,
		invalid,
		required,
	}: { disabled?: boolean; invalid?: boolean; required?: boolean } = $props();
</script>

<Field.Root name="email" {disabled} {invalid}>
	<Field.Label>Email</Field.Label>
	<Field.Control type="email" defaultValue="ada@example.com" {required} />
	<Field.Description>We never share it.</Field.Description>
	<Field.Error match={true}>Enter a valid email.</Field.Error>
</Field.Root>
<Field.Root name="news" {disabled}>
	<Field.Label>News</Field.Label>
	<Switch.Root />
</Field.Root>
