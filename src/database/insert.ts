import { type Knex } from 'knex';

/** MySQL has no INSERT ... RETURNING, so the created row is read back by its auto-increment ID. */
export async function insertAndFetch<T extends { id: number }>(
    knexTrx: Knex,
    tableName: string,
    template: object,
): Promise<T> {
    const [id] = await knexTrx(tableName).insert(template);
    return knexTrx(tableName).where({ id }).first();
}
