<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	let text = $state<OpenTUIElement<"text">>();
</script>

<!-- '"flexdirecton"' does not exist in type -->
<box flexDirecton="row" />
<!-- Type '"sideways"' is not assignable to type 'FlexDirectionString | undefined' -->
<box flexDirection="sideways" />
<!-- '"value"' does not exist in type -->
<box value="a" />
<!-- '"onmousedown"' does not exist in type -->
<box onmousedown={() => {}} />
<!-- '"onLoad"' does not exist in type -->
<box onLoad={() => {}} />
<!-- '"style"' does not exist in type -->
<box style="color: red" />
<!-- '"enablelayout"' does not exist in type -->
<box enableLayout={false} />
<!-- Type 'number' is not assignable to type '"pre"' -->
<box whiteSpace={1} />
<!-- 'OpenTUIElement<"box">' is not assignable to type 'OpenTUIElement<"text">' -->
<box bind:this={text} />
<!-- "<bxo> is not an OpenTUI element" -->
<bxo />
<!-- "<tab-selct> is not an OpenTUI element" -->
<tab-selct />
<!-- "<svelte:window> is not an OpenTUI element" -->
<svelte:window />
<!-- '"width"' does not exist in type -->
<text><span width={3}>a</span></text>
<!-- '"renderbefore"' does not exist in type -->
<text renderBefore={() => {}}>a</text>
<!-- '(value: number) => number' is not assignable to type '(this: InputRenderable, value: string) => void' -->
<input onInput={(value: number) => value} />
<!-- '"wrapmode"' does not exist in type -->
<input wrapMode="word" />
<!-- '"wrapMode"' does not exist in type -->
<tab-select wrapMode="word" />
<!-- '"flexdirection"' does not exist in type -->
<tab-select flexdirection="row" />
<!-- Property 'syntaxstyle' is missing -->
<code content="let a" />
<!-- '"target"' does not exist in type -->
<line-number target={null} />
<!-- Property 'orientation' is missing -->
<slider value={1} />
<!-- Property 'label' is missing -->
<x-badge />
<!-- '"lable"' does not exist in type -->
<x-badge label="a" lable="b" />
<!-- Type 'number' is not assignable to type 'string' -->
<x-badge label={1} />
