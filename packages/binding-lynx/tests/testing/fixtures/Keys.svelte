<script lang="ts">
	let { log }: { log: (what: string) => void } = $props();
</script>

<view onkeydown={({ key }) => log(`around ${key}`)}>
	<view
		data-testid="first"
		onkeydown={({ key, shiftKey }) => log(`${key} ${shiftKey}`)}
		ontap={({ currentTarget }) => currentTarget.invoke("setFocus", { focus: true })}
	></view>
</view>
