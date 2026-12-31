<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<view
	span-count={2}
	sticky={false}
	hidden={null}
	gone={undefined}
	data-info={{ id: 7 }}
	title={text}
>
	{text}
</view>
