<script lang="ts">
	import {
		Button,
		Field,
		type FieldRootProps,
		Fieldset,
		Form,
		type FormProps,
		keepPage,
	} from "../../../../src/index.js";
	import AppCombobox, { type AppComboboxProps } from "./app-combobox.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		...combobox
	}: AppComboboxProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<Form
		onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}
		{...form}
	>
		<Fieldset.Root disabled={isGroupOff}>
			<Field.Root name="city" {...field}>
				{#snippet children({ state })}
					<Field.Label data-testid="field-label"><text>City of birth</text></Field.Label>
					<AppCombobox {log} {...combobox} />
					<Field.Error data-testid="error" class="error" />
					<text data-testid="state">
						{["touched", "dirty", "filled", "focused"]
							.filter((name) => state[name as keyof typeof state])
							.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
							.join(" ")}
					</text>
				{/snippet}
			</Field.Root>
		</Fieldset.Root>
		<Button class="button" data-testid="submit" type="submit"><text>Send</text></Button>
		<Button class="button" data-testid="reset" type="reset"><text>Start over</text></Button>
	</Form>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.error {
			color: #c92a2a;
		}
		.button {
			height: 48px;
		}
	}
</style>
