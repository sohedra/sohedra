<!-- Reports a part's state to the test whenever it changes (a render snippet's callback). -->
<script lang="ts" generics="State">
	let { state, onState }: { state: State; onState: (state: State) => void } = $props();

	$effect.pre(() => {
		onState(state);
	});
</script>
