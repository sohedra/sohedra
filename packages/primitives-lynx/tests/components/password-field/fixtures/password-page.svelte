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
	import AppPassword, { type AppPasswordProps } from "./app-password.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		isShown = true,
		isRefused = false,
		revealed,
		...password
	}: AppPasswordProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		isShown?: boolean;
		/** Whether the app keeps the visibility itself and doesn't store what it is told. */
		isRefused?: boolean;
	} = $props();

	const given = $derived(revealed);
	let own = $derived(given);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)} {...form}>
		<Fieldset.Root disabled={isGroupOff}>
			<Field.Root name="password" {...field}>
				{#snippet children({ state })}
					<Field.Label data-testid="label"><text>Your password</text></Field.Label>
					{#if isShown}
						{#if isRefused}
							<AppPassword {log} bind:revealed={() => own, () => {}} {...password} />
						{:else}
							<AppPassword {log} bind:revealed={own} {...password} />
						{/if}
					{/if}
					<Field.Error data-testid="error" />
					<Field.Error data-testid="missing" match="valueMissing">Enter it</Field.Error>
					<text data-testid="state"
						>{["touched", "dirty", "filled", "focused"]
							.filter((name) => state[name as keyof typeof state])
							.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
							.join(" ")}</text
					>
				{/snippet}
			</Field.Root>
		</Fieldset.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
</scroll-view>
