<script module lang="ts">
	export { claimFailed, user };
</script>

{#snippet user(input: { user: string })}
	<text>[{input.user}]</text>
{/snippet}

{#snippet claimFailed(failure: { owner: string })}
	<text>({failure.owner})</text>
{/snippet}
