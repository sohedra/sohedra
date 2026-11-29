// A remote form with one field, a plan, for the Select's form reset.

import { form } from "$app/server";
import * as v from "valibot";

/** Takes a plan, or none. */
export const choosePlan = form(v.object({ plan: v.optional(v.string()) }), (data) => data);
