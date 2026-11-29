<!--
  The `prop: onOpenChangeComplete` Tests: a controlled dialog opened by an external button,
  with the popup's class switchable between two animations. The `<style>` goes to the head.
-->
<script lang="ts">
	import Root2TestDialog from "./dialog-variants-plain.svelte";

	let {
		variant = "contained",
		onOpenChangeComplete,
		classNameFor = () => "animation-test-indicator",
	}: {
		variant?: "contained" | "detached" | "multiple";
		onOpenChangeComplete?: (open: boolean) => void;
		classNameFor?: (animation: "a" | "b") => string;
	} = $props();

	let open = $state(false);
	let animation = $state<"a" | "b">("a");
</script>

<div>
	<button onclick={() => (open = true)}>Open externally</button>
	<button onclick={() => (animation = animation === "a" ? "b" : "a")}>Swap animation</button>
	<Root2TestDialog
		{variant}
		bind:open
		rootProps={{ onOpenChangeComplete }}
		popupProps={{ class: classNameFor(animation) }}
	/>
</div>
