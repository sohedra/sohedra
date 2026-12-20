import { mountPage } from "@sohedra/lynx-next";

import Page from "./Page.svelte";

// The main thread draws at once. The background waits first, as for data it reads.
if ("getJSContext" in lynx) {
	mountPage(Page);
} else {
	setTimeout(() => mountPage(Page), 0);
}
