import knex, { type Knex } from 'knex';
import knexStringcase from 'knex-stringcase';
import nock from 'nock';
import sinon, { type SinonSandbox } from 'sinon';
import { createDatabase, db, dbConfig, setDbForTests } from '../../src/database/db.ts';
import { disableLogs } from '../../src/tools/logger.ts';

disableLogs();
export let sandbox: SinonSandbox;
export let testDb: Knex;

const testDatabase = `${dbConfig.connection.database}_test`;
const tables = [
    'balance',
    'bets',
    'daily_coin',
    'game_meta',
    'loans',
    'player',
    'steve_games',
    'transactions',
    'users',
] as const;
// Foreign key checks are disabled per connection, so cleanup needs a pool that only has one
let cleanupDb: Knex;

export const testDbConfig = knexStringcase({
    ...dbConfig,
    connection: { ...dbConfig.connection, database: testDatabase },
    migrations: {
        directory: './src/database/migrations',
    },
});

before(async () => {
    await db.destroy();
    await createDatabase(testDatabase);
    cleanupDb = knex({ ...testDbConfig, pool: { ...dbConfig.pool, min: 1, max: 1 } });
    await cleanupDb.raw('DROP DATABASE ??', [testDatabase]);
    await cleanupDb.raw('CREATE DATABASE ?? CHARACTER SET utf8mb4', [testDatabase]);
    await cleanupDb.raw('USE ??', [testDatabase]);
    await cleanupDb.migrate.latest();
    await cleanupDb.raw('SET FOREIGN_KEY_CHECKS = 0');
    testDb = knex(testDbConfig);
    setDbForTests(testDb);
});

beforeEach(async () => {
    sandbox = sinon.createSandbox();
    for (const table of tables) {
        await cleanupDb(table).truncate();
    }
});

afterEach(function () {
    sandbox.restore();
    const activeMocks = nock.activeMocks();
    if (activeMocks.length) {
        this.test?.emit('error', new Error(`Not all nocks were used: ${activeMocks}`));
        nock.cleanAll();
    }
});

after(async () => {
    await testDb?.destroy();
    await cleanupDb?.raw('DROP DATABASE IF EXISTS ??', [testDatabase]);
    await cleanupDb?.destroy();
});
