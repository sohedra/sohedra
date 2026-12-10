<!-- Two providers side by side, each with its own manager. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ManagerProviderContents from "./toast-manager-isolated-contents.svelte";
</script>

<Toast.Provider>
	<ManagerProviderContents label="first" title="First toast" />
</Toast.Provider>
<Toast.Provider>
	<ManagerProviderContents label="second" title="Second toast" />
</Toast.Provider>
