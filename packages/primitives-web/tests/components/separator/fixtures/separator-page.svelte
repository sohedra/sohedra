<!-- Separators as a page renders them, between content: a horizontal and a vertical one. -->
<script lang="ts">
	import { Separator } from "#lib/components/separator/index.js";
</script>

<p>Above</p>
<Separator />
<p>Below</p>
<div style="display: flex">
	<span>Left</span>
	<Separator orientation="vertical" />
	<span>Right</span>
</div>
