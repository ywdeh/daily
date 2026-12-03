declare global {
	/** When this build was made, as an ISO date (vite.config.js). */
	const __built_at__: string;

	namespace App {
		interface Locals {
			/** The signed-in account's id, or null. */
			account: string | null;
		}
	}
}

export {};
