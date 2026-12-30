<!-- An address and its options, a fieldset in another, with one of each control. -->
<script lang="ts">
	import {
		Button,
		Checkbox,
		CheckboxGroup,
		Field,
		Fieldset,
		Form,
		Input,
		Radio,
		RadioGroup,
		Switch,
		type FormActions,
	} from "../../../../src/index.js";

	let { log = [], outer, inner }: { log?: string[]; outer?: boolean; inner?: boolean } = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
</script>

{#snippet legend(id: string)}
	<Fieldset.Legend {id}>
		{#snippet children({ state })}<text>{id} {state.disabled ? "off" : "on"}</text>{/snippet}
	</Fieldset.Legend>
{/snippet}

<Form bind:this={actions} onFormSubmit={(values) => void log.push(Object.keys(values).join())}>
	<Fieldset.Root disabled={outer}>
		{@render legend("address")}
		<Field.Root name="street"><Input id="street" width={10} /></Field.Root>
		<Fieldset.Root disabled={inner}>
			{@render legend("options")}
			<Field.Root name="gift">
				<Switch.Root id="gift" onCheckedChange={() => void log.push("gift")}
					><text>Gift</text></Switch.Root
				>
			</Field.Root>
			<Checkbox.Root id="fast" onCheckedChange={() => void log.push("fast")}
				><text>Fast</text></Checkbox.Root
			>
			<CheckboxGroup onValueChange={(value) => void log.push(value.join())}>
				<Checkbox.Root id="mail" value="mail"><text>Mail</text></Checkbox.Root>
			</CheckboxGroup>
			<RadioGroup onValueChange={(value) => void log.push(String(value))}>
				<Radio.Root id="home" value="home"><text>Home</text></Radio.Root>
			</RadioGroup>
			<Button id="more" onPress={() => void log.push("more")}>
				{#snippet children({ state })}<text>{state.disabled ? "off" : "on"}</text>{/snippet}
			</Button>
			<Button id="send" type="submit"><text>Send</text></Button>
		</Fieldset.Root>
	</Fieldset.Root>
</Form>
<input id="elsewhere" width={10} />
