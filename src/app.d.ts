declare global {
	namespace App {
		interface Locals {
			/** The signed-in account's id, or null. */
			account: string | null;
		}
	}
}

export {};
