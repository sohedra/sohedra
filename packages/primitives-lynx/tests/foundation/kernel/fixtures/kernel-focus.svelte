<!-- A view the Lynx platform focuses on a tap. -->
<script lang="ts">
	import { lynxPlatform } from "../../../../src/foundation/kernel/index.js";
</script>

<view id="target" ontap={(event) => lynxPlatform.focus.focus(event.currentTarget)}></view>
