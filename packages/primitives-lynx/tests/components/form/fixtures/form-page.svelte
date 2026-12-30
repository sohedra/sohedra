<script lang="ts">
	import {
		Button,
		Field,
		Form,
		type FormActions,
		type FormProps,
		type FormSubmitEventDetails,
		Input,
		keepPage,
		Switch,
	} from "../../../../src/index.js";

	export type FieldName = "name" | "email" | "terms" | "note";

	let {
		log = [],
		api = {},
		details = [],
		order = ["name", "email", "terms", "note"],
		off = [],
		invalid = [],
		hasSubmit = true,
		isSubmitOff = false,
		hasSecond = false,
		isSecondOff = false,
		isOtherOff = false,
		validateEmail = (value) => (String(value).includes("@") ? null : "Not an address"),
		...form
	}: FormProps & {
		/** What the app is told. */
		log?: string[];
		/** What the test calls. */
		api?: Partial<FormActions>;
		/** Why and how each submit happened. */
		details?: FormSubmitEventDetails[];
		/** The fields on the page, in their order. */
		order?: readonly FieldName[];
		/** Those that are off. */
		off?: readonly FieldName[];
		/** Those that the app calls invalid. */
		invalid?: readonly FieldName[];
		hasSubmit?: boolean;
		isSubmitOff?: boolean;
		/** Whether there is another submit button after it, and whether that is off. */
		hasSecond?: boolean;
		isSecondOff?: boolean;
		/** Whether the buttons that submit nothing are off. */
		isOtherOff?: boolean;
		validateEmail?: (value: unknown, values: Record<string, unknown>) => unknown;
	} = $props();

	let own: FormActions | undefined = $state();
	// Hands the form's actions to the test.
	$effect(() => void Object.assign(api, own));
	const place = (name: FieldName) => ({
		name,
		disabled: off.includes(name),
		invalid: invalid.includes(name),
		"data-testid": `${name}-field`,
	});
	const onValueChange = (value: unknown) => void log.push(`change ${String(value)}`);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form
		bind:this={own}
		onFormSubmit={(values, how) => {
			log.push(`submit ${JSON.stringify(values)}`);
			details.push(how);
		}}
		{...form}
	>
		{#each order as field (field)}
			{#if field === "name"}
				<Field.Root {...place("name")}>
					<Input data-testid="name" required {onValueChange} />
					<Field.Error data-testid="name-missing" match="valueMissing">Enter a name</Field.Error>
					<Field.Error data-testid="name-error" />
				</Field.Root>
			{:else if field === "email"}
				<Field.Root
					{...place("email")}
					validate={(value, values) => validateEmail(value, values) as string}
				>
					<Input data-testid="email" defaultValue="a@b.c" {onValueChange} />
					<Field.Error data-testid="email-error" />
				</Field.Root>
			{:else if field === "terms"}
				<Field.Root {...place("terms")}>
					<Switch.Root data-testid="terms" required onCheckedChange={onValueChange}>
						<Switch.Thumb />
					</Switch.Root>
					<Field.Error data-testid="terms-missing" match="valueMissing"
						>Accept the terms</Field.Error
					>
				</Field.Root>
			{:else}
				<Field.Root {...place("note")} name={undefined}>
					<Input data-testid="note" defaultValue="Hi" />
				</Field.Root>
			{/if}
		{/each}
		{#if hasSubmit}
			<Button data-testid="submit" type="submit" disabled={isSubmitOff}><text>Send</text></Button>
		{/if}
		{#if hasSecond}
			<Button data-testid="second" type="submit" disabled={isSecondOff}><text>Draft</text></Button>
		{/if}
		<Button data-testid="reset" type="reset" disabled={isOtherOff}><text>Clear</text></Button>
		<Button data-testid="other" disabled={isOtherOff}><text>Help</text></Button>
	</Form>
</scroll-view>
