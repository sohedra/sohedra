<script lang="ts">
	import {
		Autocomplete,
		Button,
		Field,
		Input,
		keepPage,
		NumberField,
		OTPField,
	} from "../../../../src/index.js";
	import AppCombobox from "./app-combobox.svelte";

	let { log = [], isHelpOff = false }: { log?: string[]; isHelpOff?: boolean } = $props();
</script>

{#snippet inGroup()}
	<Button data-testid="help" disabled={isHelpOff} ontap={() => void log.push("help")}>
		<text>?</text>
	</Button>
	<Field.Root><Input data-testid="note" /></Field.Root>
	<NumberField.Root defaultValue={5}><NumberField.Input data-testid="nights" /></NumberField.Root>
	<Autocomplete.Root items={["TR", "DE"]}>
		<Autocomplete.Input data-testid="country" />
	</Autocomplete.Root>
	<OTPField.Root length={4} data-testid="code" />
	<!-- The group leaves the focus alone, which an `<input>` in it takes over. -->
	<input data-testid="own" ignore-focus={false} />
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<AppCombobox {log} {inGroup} />
</scroll-view>
