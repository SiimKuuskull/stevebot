import { log } from '../../tools/logger.ts';
import { db } from '../db.ts';
import { insertAndFetch } from '../insert.ts';
import { type Player } from '../models/player.model.ts';

export async function addPlayer(template: Partial<Player>) {
    const player = await insertAndFetch<Player & { id: number }>(db, 'player', template);
    log(`Added player ${player.gameName}#${player.tagLine}`);
    return player;
}

export function findTrackedPlayer() {
    const player = db('player').where({ isTracked: true }).first();
    return player;
}
export async function unTrackAll() {
    await db('player').delete();
}
