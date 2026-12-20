<script lang="ts">
	const { label }: { label: string } = $props();

	let count = $state(0);
	const size = () => "32px";
</script>

<view class="counter" style="padding: 120px 24px" flatten ontap={() => count++}>
	<text style="color: green; /* a.b */" style:font-size={size()}>{label}: {count}</text>
</view>
