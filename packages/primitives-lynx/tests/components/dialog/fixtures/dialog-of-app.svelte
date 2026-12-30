<script lang="ts">
	import { Button, Checkbox, Dialog, Field, Form, Input, keepPage } from "../../../../src/index.js";
	import AppSlider from "../../slider/fixtures/app-slider.svelte";
	import AppDialog from "./app-dialog.svelte";

	let { log = [] }: { log?: string[] } = $props();

	let open = $state(false);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<AppDialog
		label="Edit the profile"
		bind:open
		onOpenChange={(open, { reason }) => void log.push(`${open ? "open" : "close"} ${reason}`)}
	>
		<Form
			onFormSubmit={(values) => {
				log.push(`saved ${JSON.stringify(values)}`);
				open = false;
			}}
		>
			<Field.Root name="name">
				<Field.Label><text>Name</text></Field.Label>
				<Input data-testid="name" required />
				<Field.Error data-testid="error" match="valueMissing">Write a name</Field.Error>
			</Field.Root>
			<AppSlider {log} defaultValue={20} />
			<Checkbox.Root data-testid="public"><text>Public</text></Checkbox.Root>
			<Button type="submit" data-testid="save"><text>Save</text></Button>
		</Form>
		{#snippet footer()}
			<Dialog.Close data-testid="cancel">
				<text>Cancel</text>
				<Button data-testid="help" ontap={() => void log.push("help")}><text>?</text></Button>
			</Dialog.Close>
		{/snippet}
	</AppDialog>
</scroll-view>
