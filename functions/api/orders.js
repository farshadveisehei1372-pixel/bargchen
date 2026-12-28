import { fail } from "./admin/_utils.js";

// The storefront has transitioned to a botanical reference. Historical orders remain available to the admin.
export async function onRequestPost() {
  return fail("The store no longer accepts new orders", 410);
}
