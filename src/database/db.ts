import knex, { type Knex } from 'knex';
import { config as envConfig } from 'dotenv';
import { log } from '../tools/logger.ts';
import knexStringcase from 'knex-stringcase';
import { createProGamers } from '../services/player.service.ts';
import { type Balance } from './models/balance.model.ts';
import { type Transaction } from './models/transactions.model.ts';
import { type User } from './models/user.model.ts';
import { type DailyCoin } from './models/dailyCoin.model.ts';
import { type GameMeta } from './models/gameMeta.model.ts';
import { type Loan } from './models/loan.model.ts';
import { type Player } from './models/player.model.ts';
import { type SteveGame } from './models/steveGame.model.ts';
import { type Bet } from './models/bet.model.ts';

envConfig({ path: '.env.config', quiet: true });
const database = process.env.MYSQL_DATABASE || 'stevebot';
const serverConnection = {
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    ...(process.env.MYSQL_SSL === 'true' && { ssl: { rejectUnauthorized: true } }),
    charset: 'utf8mb4',
    // Dates are stored in UTC, see also setupSession
    timezone: 'Z',
    // Riot game IDs are BIGINTs, return them as strings
    supportBigNumbers: true,
    bigNumberStrings: true,
    typeCast: castColumn,
};

export const dbConfig = {
    client: 'mysql2',
    connection: { ...serverConnection, database },
    pool: {
        min: 2,
        max: 10,
        afterCreate: setupSession,
    },
    migrations: {
        directory: 'dist/database/migrations/',
    },
};

export let db = knex(
    knexStringcase({
        ...dbConfig,
    }),
);

export function setDbForTests(testDb: Knex) {
    db = testDb;
}

declare module 'knex/types/tables' {
    interface Tables {
        balance: Balance;
        bets: Bet;
        daily_coin: DailyCoin;
        game_meta: GameMeta;
        loans: Loan;
        player: Player;
        steve_games: SteveGame;
        transactions: Transaction;
        users: User;
    }
}

export async function runDatabaseMigrations() {
    await createDatabase();
    log('Running migrations');
    if (process.env.RECREATE_DB === 'true') {
        await dropEverything();
    }
    await db.migrate.latest();
    await createProGamers();
}

export async function createDatabase(name = database) {
    const serverDb = knex({ client: dbConfig.client, connection: serverConnection });
    try {
        await serverDb.raw('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [name]);
    } catch (error: any) {
        // Hosted users often can't create databases, migrations will fail if it doesn't exist
        if (error.code !== 'ER_DBACCESS_DENIED_ERROR') {
            throw error;
        }
        log(`No permission to create database ${name}, assuming it exists`);
    } finally {
        await serverDb.destroy();
    }
}

function castColumn(field: any, next: () => unknown) {
    // MySQL has no boolean type, knex creates booleans as TINYINT(1)
    if (field.type === 'TINY' && field.length === 1) {
        const value = field.string();
        return value === null ? null : value === '1';
    }
    // MariaDB stores JSON as text, so the driver doesn't parse game_meta.meta like it does on MySQL
    if (field.type === 'BLOB' && field.name === 'meta') {
        const value = field.string();
        return value === null ? null : JSON.parse(value);
    }
    return next();
}

function setupSession(connection: any, done: (error: Error | null, connection: any) => void) {
    connection.query(`SET time_zone = '+00:00'`, (error: Error | null) => {
        if (error) {
            done(error, connection);
            return;
        }
        // Balance updates and refunds rely on seeing rows committed by other transactions
        connection.query('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED', (error: Error | null) =>
            done(error, connection),
        );
    });
}

async function dropEverything() {
    await db.raw('DROP TABLE IF EXISTS balance');
    await db.raw('DROP TABLE IF EXISTS bets');
    await db.raw('DROP TABLE IF EXISTS player');
    await db.raw('DROP TABLE IF EXISTS loans');
    await db.raw('DROP TABLE IF EXISTS daily_coin');
    await db.raw('DROP TABLE IF EXISTS game_meta');
    await db.raw('DROP TABLE IF EXISTS users');
    await db.raw('DROP TABLE IF EXISTS steve_games');
    await db.raw('DROP TABLE IF EXISTS transactions');
    await db.raw('DROP TABLE IF EXISTS knex_migrations');
    await db.raw('DROP TABLE IF EXISTS knex_migrations_lock');
}
