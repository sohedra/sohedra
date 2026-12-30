<script lang="ts">
	import { Avatar, type ImageLoadingStatus } from "@sohedra/primitives-lynx/avatar";

	// One red pixel, and a picture that isn't one.
	const SOURCES = [
		"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
		"data:image/png;base64,AAAA",
	];
	const statuses: ImageLoadingStatus[] = $state(["idle", "idle"]);
	const circle = "width: 64px; height: 64px; border-radius: 32px; overflow: hidden";
	const cover = "position: absolute; top: 0; left: 0; width: 64px; height: 64px";
</script>

{#each SOURCES as src, index (src)}
	<Avatar.Root style={`${circle}; margin-bottom: 8px; background-color: #e5e5e5`}>
		<Avatar.Fallback style="padding: 20px"><text>AB</text></Avatar.Fallback>
		<Avatar.Image
			{src}
			style={cover}
			accessibility-label="Ada Byron"
			onLoadingStatusChange={(status) => (statuses[index] = status)}
		/>
	</Avatar.Root>
	<text style="margin-bottom: 24px">{statuses[index]}</text>
{/each}
