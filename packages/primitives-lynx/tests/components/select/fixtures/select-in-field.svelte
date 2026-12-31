<script lang="ts">
	import {
		Button,
		Field,
		type FieldRootProps,
		Fieldset,
		Form,
		type FormProps,
		Input,
		keepPage,
	} from "../../../../src/index.js";
	import AppSelect, { type AppSelectProps } from "./app-select.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		hasOwner = false,
		...select
	}: AppSelectProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		/** Whether the form asks for the owner's name first. */
		hasOwner?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<Form
		onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}
		{...form}
	>
		{#if hasOwner}
			<Field.Root name="owner"><Input data-testid="owner" class="owner" required /></Field.Root>
		{/if}
		<Fieldset.Root disabled={isGroupOff}>
			<Field.Root name="color" {...field}>
				{#snippet children({ state })}
					<Field.Label data-testid="field-label" class="field-label">
						<text>Color of the car</text>
					</Field.Label>
					<AppSelect {log} {...select} />
					<Field.Description data-testid="hint">
						<text>You can change it later.</text>
					</Field.Description>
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
		<Button class="button" data-testid="submit" type="submit"><text>Order</text></Button>
		<Button class="button" data-testid="reset" type="reset"><text>Start over</text></Button>
	</Form>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.field-label {
			margin-bottom: 8px;
		}
		.owner {
			height: 44px;
		}
		.error {
			color: #c92a2a;
		}
		.button {
			height: 48px;
			border-radius: 12px;
		}
	}
</style>
