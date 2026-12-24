/** Environment for the local server that bin/cli.js starts. */
export function serverEnv({ port, cwd, sessionId, debug }) {
    return {
        ...process.env,
        // Without HOST the server listens on every network interface, not only this computer.
        HOST: 'localhost',
        PORT: port.toString(),
        TXT_FORGE_CWD: cwd,
        ORIGIN: `http://localhost:${port}`,
        FORGE_SESSION_ID: sessionId,
        node_env: 'production',
        TXT_FORGE_DEBUG: debug ? 'true' : 'false'
        // REMOVED TXT_FORGE_SINGLE from env.
        // We now pass strict control flags via the API body for auto mode.
        // UI mode ignores them completely.
    };
}
