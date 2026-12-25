<script lang="ts">
	let phone = $state("");
</script>

<input
	data-testid="phone"
	value={phone}
	oninput={({ detail }) => (phone = detail.value.length === 3 ? `${detail.value}-` : detail.value)}
/>
<input data-testid="short" maxlength={3} />
