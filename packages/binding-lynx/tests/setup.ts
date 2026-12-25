import { afterEach } from "@rstest/core";

import { unmountAll } from "./helpers/background.ts";
import { endPages } from "./helpers/page.ts";
import { endThreads } from "./helpers/threads.ts";

afterEach(() => {
	endPages();
	endThreads();
	unmountAll();
});
