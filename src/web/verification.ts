/** LOCAL MOCK of the bot check. The release Worker has no bot check configured, so it refuses every chat request. */
export const localToken = () => `local-${crypto.randomUUID()}`;
