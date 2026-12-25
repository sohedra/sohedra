<!--
	A component given CSS custom properties, which Svelte wraps in an element that holds them: in
	markup, and in SVG's namespace.
-->
<script lang="ts">
	import Tone from "./elements-css-props-tone.svelte";

	let { tone = "green" }: { tone?: string } = $props();
</script>

<view class="markup"><Tone --tone={tone} /></view>
<svg><Tone --tone={tone} /></svg>
