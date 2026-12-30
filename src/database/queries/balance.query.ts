import { db } from '../db.ts';
import { insertAndFetch } from '../insert.ts';
import { type Knex } from 'knex';
import lodash from 'lodash';
import { log } from '../../tools/logger.ts';
import { type Balance } from '../models/balance.model.ts';

// Rounded so that repeated reductions end at exactly 0
const REDUCED_PENALTY_SQL = 'ROUND(penalty - 0.1, 2)';

export async function findUserBalance(userId: string) {
    return db('balance').where('userId', userId).first();
}

export async function getAllBalances() {
    return db('balance').orderBy('amount', 'desc');
}

export async function getAllCurrency() {
    const [totalAmount] = await db('balance').sum({ sum: 'amount' });
    log(`Total balance: ${totalAmount.sum}`);
    return totalAmount;
}

export async function updateBalance(userId: string, amount: number, hasPenaltyChanged?: boolean, knexTrx: Knex = db) {
    await knexTrx('balance')
        .where({ userId })
        .update({
            amount: knexTrx.raw('amount + ?', [amount]),
            ...(hasPenaltyChanged && { penalty: knexTrx.raw(REDUCED_PENALTY_SQL) }),
        });
    return (await knexTrx('balance').where({ userId }).first()) as Balance;
}

export async function updateBalancePenalty(userId: string) {
    await db('balance')
        .where({ userId })
        .update({ penalty: db.raw(REDUCED_PENALTY_SQL) });
}

export async function createUserBalance(template: Partial<Balance>, knexTxn = db) {
    const balance = await insertAndFetch<Balance>(knexTxn, 'balance', { amount: 100, ...template });

    log(`Created a new betting account for ${balance.userName} with ${balance.amount} starting credit. `);
    return balance;
}

export async function getExistingPenalty(userId: string) {
    const balance = await findUserBalance(userId);
    return balance?.penalty;
}
export async function getBankruptcyCount(userId: string) {
    const balance = await findUserBalance(userId);
    return balance?.bankruptcy;
}

export async function declareBalanceBankruptcy(userId: string, count: number) {
    await db('balance')
        .where({ userId })
        .update({ bankruptcy: count, penalty: (count + 1) / 10 });
    return (await findUserBalance(userId)) as Balance;
}

export async function updateLateLoanBalance(userId: string) {
    const balance = await db('balance').where('userId', userId).first();
    if (!balance) {
        throw new Error(`Could not find balance for user ${userId}`);
    }
    log(`Adding a penalty to ${balance.userName}`);
    return await db('balance')
        .where('userId', userId)
        .update({ penalty: lodash.round(balance.penalty + 0.3, 2) });
}
export async function getAllBalancesCount() {
    const [{ count }] = await db('balance').count({ count: '*' });
    return count;
}

export async function findAllUserBalances() {
    const allUserBalances = db<Balance>('balance').where('id');
    return allUserBalances;
}
