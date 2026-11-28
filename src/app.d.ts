declare global {
	/** From package.json, put in at build time (vite.config.js). */
	const __APP_VERSION__: string;
	/** When this build was made, as an ISO date. */
	const __BUILT_AT__: string;

	namespace App {
		interface Locals {
			/** The signed-in account's id, or null. */
			account: string | null;
		}
	}
}

export {};
