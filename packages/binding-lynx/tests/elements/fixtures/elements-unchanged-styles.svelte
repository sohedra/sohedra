<!--
	A class and a style beside a text: a change to the text leaves them as they were.
-->
<script lang="ts">
	let {
		count = 0,
		tone = "calm",
		color = "red",
	}: { count?: number; tone?: string; color?: string } = $props();
</script>

<view class="counter {tone}" style="color: {color};">
	<text>{count}</text>
</view>
