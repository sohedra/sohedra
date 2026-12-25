// Before the binding, which reads Lynx's globals as it loads.
import "./globals.ts";
import { afterEach, expect } from "@rstest/core";

import { matchers } from "./matchers.ts";
import { cleanup } from "./page.ts";

expect.extend(matchers);
afterEach(cleanup);
