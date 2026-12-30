import { Knex } from 'knex';
import { addTimestamps } from '../timestamps.ts';

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable('steve_games', function (table) {
        table.increments('id');
        table.bigint('game_id').notNullable().defaultTo(0).unique();
        table.string('game_status').notNullable().defaultTo('IN PROGRESS');
        table.double('game_start').notNullable().defaultTo(0);
        table.bigint('game_end').notNullable().defaultTo(0);
        table.boolean('game_result');
        table.datetime('created_at', { precision: 6 }).defaultTo(knex.fn.now(6));
    });

    await knex.schema.createTable('balance', (table) => {
        table.increments('id');
        table.string('user_id').notNullable().unique();
        table.string('user_name').notNullable();
        addTimestamps(knex, table);
        table.double('amount').notNullable().defaultTo(0);
        table.double('penalty').notNullable().defaultTo(0);
        table.integer('bankruptcy').notNullable().defaultTo(0);
        table.datetime('daily_coin', { precision: 6 });
    });

    await knex.schema.createTable('bets', (table) => {
        table.increments('id').primary();
        table.string('user_id').notNullable();
        table.double('amount').notNullable().defaultTo(0);
        table.double('odds').notNullable().defaultTo(2);
        table.bigint('game_id').notNullable().defaultTo(0);
        table.string('guess').notNullable().defaultTo('IN PROGRESS');
        table.string('result').notNullable().defaultTo('IN PROGRESS');
        table.double('game_start').notNullable().defaultTo(0);
        addTimestamps(knex, table);
    });

    await knex.schema.createTable('loans', (table) => {
        table.increments('id').primary();
        table.string('user_id').notNullable();
        table.double('amount').notNullable().defaultTo(0);
        table.double('interest').notNullable().defaultTo(0.08);
        addTimestamps(knex, table);
        table.datetime('deadline', { precision: 6 }).notNullable();
        table.string('payback').notNullable().defaultTo('UNRESOLVED');
    });

    await knex.schema.createTable('player', (table) => {
        table.increments().primary().notNullable();
        addTimestamps(knex, table);
        table.string('game_name').notNullable();
        table.string('tag_line').notNullable();
        table.string('puuid').notNullable();
        //table.string('summoner_id').notNullable();
        //table.string('account_id').notNullable();
        table.boolean('is_tracked').notNullable().defaultTo(false);
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable('steve_games');
    await knex.schema.dropTable('balance');
    await knex.schema.dropTable('bets');
    await knex.schema.dropTable('player');
    await knex.schema.dropTable('loans');
}
