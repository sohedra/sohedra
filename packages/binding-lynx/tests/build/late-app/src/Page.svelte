<script lang="ts">
	let count = $state(0);

	$effect(() => () => {
		throw new Error("The teardown threw.");
	});
</script>

<view class="counter" ontap={() => count++}><text>Count: {count}</text></view>
