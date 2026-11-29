<!--
  Two native labels for `radio-input-a` and `radio-input-b`, and a grouped Radio.Root whose `id`
  starts at `radio-input-a`; the Toggle button moves it to `radio-input-b`, a change of the
  fixture's own state.
-->
<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";

	let id = $state("radio-input-a");
</script>

<label for="radio-input-a">Label A</label>
<label for="radio-input-b">Label B</label>
<RadioGroup>
	<RadioRoot value="a" {id} />
</RadioGroup>
<button type="button" onclick={() => (id = "radio-input-b")}>Toggle</button>
