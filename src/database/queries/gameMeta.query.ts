import { db } from '../db.ts';
import { insertAndFetch } from '../insert.ts';
import { type GameMeta } from '../models/gameMeta.model.ts';

export async function createGameMeta(template: Partial<GameMeta>) {
    return insertAndFetch<GameMeta>(db, 'game_meta', { ...template, meta: JSON.stringify(template.meta) });
}

export async function findGameMetaBySteveGameId(steveGameId: number) {
    return db('game_meta').where({ steveGameId }).first();
}
