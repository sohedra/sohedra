<script lang="ts">
	import type { LynxMouseEvent, LynxTouchEvent, LynxWheelEvent } from "@sohedra/svelte-lynx";

	let { log }: { log: (what: string) => void } = $props();

	const tell = (who: string) => (event: LynxMouseEvent) =>
		log(`${who} ${event.type} ${event.button} ${event.buttons} ${event.pageX} ${event.x}`);
	const mouse = (who: string) => ({
		onmouseenter: tell(who),
		onmousedown: tell(who),
		onmouseup: tell(who),
		onwheel: ({ deltaY, pageX }: LynxWheelEvent) => log(`${who} wheel ${deltaY} at ${pageX}`),
	});
	function ontouchmove({ touches: [touch] }: LynxTouchEvent) {
		const { pageX, pageY, clientX, clientY } = touch!;
		log(`finger at ${pageX} ${pageY}, on the screen at ${clientX} ${clientY}`);
	}
</script>

<view {...mouse("around")}>
	<view data-testid="row" {...mouse("row")} {ontouchmove}></view>
</view>
