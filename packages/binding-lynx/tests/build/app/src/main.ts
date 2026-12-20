import { mountPage } from "@sohedra/lynx-next";

import Counter from "./Counter.svelte";

mountPage(Counter, { props: { label: "Count" } });
