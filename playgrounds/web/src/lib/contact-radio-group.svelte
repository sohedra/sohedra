<!--
  The signup form's contact method: a Fieldset rendered as a RadioGroup, its legend naming the
  group, one Field.Item and Field.Label per method. Every prop goes to the RadioGroup, `bind:value`
  too.
-->
<script lang="ts">
	import { Field } from "@sohedra/primitives-web/field";
	import { Fieldset } from "@sohedra/primitives-web/fieldset";
	import { Radio } from "@sohedra/primitives-web/radio";
	import { RadioGroup, type RadioGroupProps } from "@sohedra/primitives-web/radio-group";

	import { type Contact, CONTACTS } from "./signup.js";

	let { value = $bindable(), ...group }: RadioGroupProps<Contact> = $props();
</script>

<Fieldset.Root class="fieldset">
	{#snippet render({ props, children })}
		<RadioGroup {...props} bind:value {...group}>{@render children?.()}</RadioGroup>
	{/snippet}
	<Fieldset.Legend class="legend">Contact me by</Fieldset.Legend>
	{#each CONTACTS as contact (contact.value)}
		<Field.Item class="item">
			<Field.Label class="label">
				<Radio.Root class="radio" value={contact.value}>
					<Radio.Indicator class="radio-indicator" />
				</Radio.Root>
				{contact.label}
			</Field.Label>
		</Field.Item>
	{/each}
</Fieldset.Root>
