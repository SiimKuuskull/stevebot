import { type Knex } from 'knex';

/** Adds created_at and updated_at in microseconds, MySQL defaults to whole seconds. */
export function addTimestamps(knex: Knex, table: Knex.CreateTableBuilder, options?: { autoUpdate: boolean }) {
    const now = 'CURRENT_TIMESTAMP(6)';
    table.datetime('created_at', { precision: 6 }).notNullable().defaultTo(knex.raw(now));
    table
        .datetime('updated_at', { precision: 6 })
        .notNullable()
        .defaultTo(knex.raw(options?.autoUpdate ? `${now} ON UPDATE ${now}` : now));
}
