<!--
	Attribute values that can't cross to the main thread: `value` goes on a view that is shown and on
	one `extra` adds; `box` changes in place after it is set.
-->
<script lang="ts">
	let {
		value = 1,
		label = "a",
		extra = false,
	}: { value?: unknown; label?: string; extra?: boolean } = $props();

	const box = { n: 1 };
	// Changes the box after the template set it, before the patch goes.
	$effect(() => {
		box.n = 2;
	});
</script>

<view class="shown" data-value={value}><text>{label}</text></view>
{#if extra}
	<view class="extra" data-value={value} title="extra"></view>
{/if}
<view class="box" data-box={box}></view>
