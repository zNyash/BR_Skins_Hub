/** How long things are kept, in seconds: lists and counts for an hour, single pages for 5 min. */
export const HOUR = 60 * 60;
export const FIVE_MINUTES = 5 * 60;

/** Headers for a public page seen by a logged-out visitor: their browser keeps it this long. */
export const browserCache = (seconds: number) => ({
	"cache-control": `private, max-age=${seconds}`,
	// Logging in or switching the language changes the cookies, so the browser asks again.
	vary: "Cookie"
});
