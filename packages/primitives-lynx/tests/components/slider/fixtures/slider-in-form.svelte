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
	import AppSlider, { type AppSliderProps } from "./app-slider.svelte";

	let {
		log = [],
		field = {},
		form = {},
		isGroupOff = false,
		hasField = true,
		isShown = true,
		...slider
	}: AppSliderProps & {
		field?: FieldRootProps;
		form?: FormProps;
		/** Whether the fieldset around the field is off. */
		isGroupOff?: boolean;
		hasField?: boolean;
		isShown?: boolean;
	} = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values) => void log.push(`submit ${JSON.stringify(values)}`)} {...form}>
		<Fieldset.Root disabled={isGroupOff}>
			{#if hasField}
				<Field.Root name="volume" {...field}>
					{#snippet children({ state })}
						<Field.Label data-testid="label"><text>How loud</text></Field.Label>
						{#if isShown}<AppSlider {log} {...slider} />{/if}
						<Field.Error data-testid="error" />
						<text data-testid="state"
							>{["touched", "dirty", "filled", "focused"]
								.filter((name) => state[name as keyof typeof state])
								.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
								.join(" ")}</text
						>
					{/snippet}
				</Field.Root>
			{:else}
				<AppSlider {log} {...slider} />
			{/if}
		</Fieldset.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
</scroll-view>
