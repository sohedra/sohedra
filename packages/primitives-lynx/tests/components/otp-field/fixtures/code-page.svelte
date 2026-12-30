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
	import AppCode, { type AppCodeProps } from "./app-code.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		hasForm = true,
		isShown = true,
		isRefused = false,
		value,
		...code
	}: AppCodeProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		/** Whether the code is in a form. */
		hasForm?: boolean;
		isShown?: boolean;
		/** Whether the app keeps the value itself and doesn't store what it is told. */
		isRefused?: boolean;
	} = $props();

	const given = $derived(value);
	let own = $derived(given);
</script>

{#snippet page()}
	<Fieldset.Root disabled={isGroupOff}>
		<Field.Root name="code" {...field}>
			{#snippet children({ state })}
				<Field.Label data-testid="label"><text>The code we sent you</text></Field.Label>
				{#if isShown}
					{#if isRefused}
						<AppCode {log} bind:value={() => own, () => {}} {...code} />
					{:else}
						<AppCode {log} bind:value={own} {...code} />
					{/if}
				{/if}
				<Field.Error data-testid="error" />
				<Field.Error data-testid="missing" match="valueMissing">Enter the code</Field.Error>
				<Field.Error data-testid="incomplete" match="patternMismatch">Too short</Field.Error>
				<text data-testid="state"
					>{["touched", "dirty", "filled", "focused"]
						.filter((name) => state[name as keyof typeof state])
						.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
						.join(" ")}</text
				>
			{/snippet}
		</Field.Root>
	</Fieldset.Root>
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	{#if hasForm}
		<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)} {...form}>
			{@render page()}
			<Button data-testid="submit" type="submit"><text>Send</text></Button>
			<Button data-testid="reset" type="reset"><text>Clear</text></Button>
		</Form>
	{:else}
		{@render page()}
	{/if}
	<text data-testid="value">{own || "none"}</text>
</scroll-view>
