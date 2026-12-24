import { createServer } from 'http';
import type { AddressInfo } from 'net';
import { expect, test } from 'vitest';
import { serverEnv } from '../bin/server-env.js';

test('the server only listens on this computer', async () => {
    const env = serverEnv({ port: 0, cwd: '.', sessionId: 'x', debug: false });
    const server = createServer();
    await new Promise<void>(resolve => server.listen(Number(env.PORT), env.HOST, resolve));
    const { address } = server.address() as AddressInfo;
    server.close();
    expect(['127.0.0.1', '::1']).toContain(address);
});
