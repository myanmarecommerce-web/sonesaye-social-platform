export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Sonesaye uses its own native authentication page.
// Keep this helper for existing callers, but never redirect to an external
// Manus/OAuth portal.
export const getLoginUrl = () => "/auth";
