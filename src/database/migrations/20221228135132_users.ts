import { Knex } from 'knex';
import { addTimestamps } from '../timestamps.ts';

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable('users', (table) => {
        table.string('id').unique().primary();
        addTimestamps(knex, table, { autoUpdate: true });
        table.string('name').notNullable();
        table.string('game_name');
        table.string('tag_line');
        table.string('puuid');
        //table.string('summonerid');
    });
    await knex.schema.createTable('game_meta', (table) => {
        table.increments();
        addTimestamps(knex, table, { autoUpdate: true });
        table.json('meta').notNullable();
        table.integer('steve_game_id').unsigned().references('id').inTable('steve_games').onDelete('cascade');

        table.index('steve_game_id');
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable('users');
    await knex.schema.dropTable('game_meta');
}
