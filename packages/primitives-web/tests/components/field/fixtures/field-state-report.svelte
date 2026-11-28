<!--
  Reports a part's state to the test whenever it changes. A snippet can't run an effect, so a
  Field.Validity's or a render snippet's state reaches the test through this component.
-->
<script lang="ts" generics="State">
	let { state, onState }: { state: State; onState: (state: State) => void } = $props();

	$effect.pre(() => {
		onState(state);
	});
</script>
