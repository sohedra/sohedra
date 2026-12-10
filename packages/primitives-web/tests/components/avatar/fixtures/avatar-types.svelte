<!--
  Not rendered: `pnpm check` types it, so the image accepts the native responsive and loading
  `<img>` props and every part's state carries the loading status. The demo types none of that.
-->
<script lang="ts">
	import { Avatar, type ImageLoadingStatus } from "#lib/index.js";

	function expectStatus(status: ImageLoadingStatus): ImageLoadingStatus {
		return status;
	}
</script>

<Avatar.Root>
	{#snippet render({ props, state })}
		<span {...props} data-status={expectStatus(state.imageLoadingStatus)}></span>
	{/snippet}
</Avatar.Root>

<Avatar.Root>
	<Avatar.Image
		crossorigin="anonymous"
		keepMounted
		referrerpolicy="no-referrer"
		sizes="48px"
		srcset="avatar.png 1x, avatar@2x.png 2x"
		onLoadingStatusChange={(status) => expectStatus(status)}
	>
		{#snippet render({ props, state })}
			<img alt="" {...props} data-status={expectStatus(state.imageLoadingStatus)} />
		{/snippet}
	</Avatar.Image>
	<Avatar.Fallback delay={100}>
		{#snippet render({ props, state })}
			<span {...props} data-status={expectStatus(state.imageLoadingStatus)}></span>
		{/snippet}
	</Avatar.Fallback>
</Avatar.Root>
