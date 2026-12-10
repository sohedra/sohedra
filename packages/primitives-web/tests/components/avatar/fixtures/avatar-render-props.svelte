<!--
  A kept-mounted Avatar.Image through a render snippet (the demo's image takes the part's
  element): either an `<img>` with its own source props that the spread props follow, or one that
  reports the keys of the props it is given.
-->
<script lang="ts">
	import { Avatar } from "#lib/components/avatar/index.js";

	let { onKeys }: { onKeys?: (keys: string[]) => void } = $props();
</script>

<div style="position: absolute; top: 100000px">
	<Avatar.Root>
		{#if onKeys}
			<Avatar.Image
				keepMounted
				src="avatar.png"
				loading="lazy"
				sizes="48px"
				srcset="avatar.png 1x, avatar@2x.png 2x"
			>
				{#snippet render({ props })}
					{onKeys(Object.keys(props))}
					<img alt="" {...props} />
				{/snippet}
			</Avatar.Image>
		{:else}
			<Avatar.Image keepMounted>
				{#snippet render({ props })}
					<img
						alt=""
						data-testid="image"
						loading="lazy"
						sizes="48px"
						src="avatar.png"
						srcset="avatar.png 1x"
						{...props}
					/>
				{/snippet}
			</Avatar.Image>
		{/if}
		<Avatar.Fallback>JD</Avatar.Fallback>
	</Avatar.Root>
</div>
