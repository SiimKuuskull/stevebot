import { Knex } from 'knex';
import { addTimestamps } from '../timestamps.ts';

export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable('transactions', (table) => {
        table.increments();
        addTimestamps(knex, table, { autoUpdate: true });
        table.double('amount').notNullable();
        table.double('balance').notNullable();
        table.string('type').notNullable();
        table.string('user_id').notNullable();
        table.integer('external_transaction_id').notNullable();

        table.index('created_at');
        table.index('user_id');
        table.index('type');
    });

    await knex.schema.createTable('daily_coin', (table) => {
        table.increments();
        addTimestamps(knex, table, { autoUpdate: true });
        table.string('user_id').notNullable();
        table.integer('transaction_id').unsigned().references('id').inTable('transactions').onDelete('cascade');

        table.index('created_at');
    });
}

export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTable('daily_coin');
    await knex.schema.dropTable('transactions');
}
