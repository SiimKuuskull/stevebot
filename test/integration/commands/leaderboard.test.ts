import { SteveGameStatus } from '../../../src/database/models/steveGame.model.ts';
import { createSteveGame } from '../../../src/database/queries/steveGames.query.ts';
import { addPlayer } from '../../../src/database/queries/player.query.ts';
import { MessageFlags } from 'discord.js';
import { expect } from 'chai';
import { BetResult } from '../../../src/database/models/bet.model.ts';
import { createBet } from '../../../src/database/queries/bets.query.ts';
import { leaderboard } from '../../../src/services/discord/commands/leaderboard/leaderboard.ts';
import {
    getTestBalanceTemplate,
    getTestBetTemplate,
    getTestGameTemplate,
    getTestInteraction,
    getTestTrackedPlayerTemplate,
    TEST_DISCORD_USER_2,
} from '../../test-data.ts';
import { sandbox, testDb } from '../init.ts';
import { createUserBalance } from '../../../src/database/queries/balance.query.ts';

describe('Discord command - /leaderboard', () => {
    const { execute } = leaderboard;
    it('Should return a reply if there is no currency nor active players', async () => {
        const interaction = getTestInteraction();
        const spy = sandbox.spy(interaction, 'reply');

        await execute(interaction);

        const balances = await testDb('balance');
        expect(balances.length).to.eq(0);
        expect(spy.args[0][0]).to.deep.equal({
            content: `Muumiorus pole praegu aktiivseid muumisid, proovi hiljem uuesti!`,
            components: [],
            flags: MessageFlags.Ephemeral,
        });
    });
    it('Should return a reply if there are no finalised bets', async () => {
        await createUserBalance(getTestBalanceTemplate({ amount: 100 }));
        const player = await addPlayer(getTestTrackedPlayerTemplate({ isTracked: false }));
        const game = await createSteveGame(
            getTestGameTemplate({ playerId: player.id, gameStatus: SteveGameStatus.COMPLETED }),
        );
        await createBet(
            getTestBetTemplate({ steveGameId: game.id, guess: BetResult.LOSE, result: BetResult.IN_PROGRESS, odds: 2 }),
        );
        const interaction = getTestInteraction();
        const spy = sandbox.spy(interaction, 'reply');

        await execute(interaction);

        const bets = await testDb('bets').whereNot({ result: BetResult.IN_PROGRESS });
        await testDb('balance');

        expect(spy.args[0][0]).to.deep.equal({
            content: `Hetkel ei ole lõpetatud panuseid`,
            components: [],
            flags: MessageFlags.Ephemeral,
        });
        expect(bets.length).to.eq(0);
        expect(spy.calledOnce).to.eq(true);
    });
    it('Should return a reply if there are finalised bets', async () => {
        await createUserBalance(getTestBalanceTemplate({ amount: 10 }));
        const player = await addPlayer(getTestTrackedPlayerTemplate({ isTracked: false }));
        const game = await createSteveGame(
            getTestGameTemplate({ playerId: player.id, gameStatus: SteveGameStatus.COMPLETED }),
        );
        await createBet(
            getTestBetTemplate({ steveGameId: game.id, guess: BetResult.WIN, result: BetResult.WIN, odds: 2 }),
        );
        const interaction = getTestInteraction();
        const spy = sandbox.spy(interaction, 'reply');

        await execute(interaction);

        await testDb('balance');
        const bets = await testDb('bets').whereNot({ result: BetResult.IN_PROGRESS });
        expect(bets.length).to.eq(1);
        expect(spy.calledOnce).to.eq(true);
    });
    it('Should show the numbers of each player on the same row as their name', async () => {
        const { LOSE, WIN } = BetResult;
        const { id: userId, tag: userName } = TEST_DISCORD_USER_2;
        await createUserBalance(getTestBalanceTemplate({ amount: 70 }));
        await createUserBalance(getTestBalanceTemplate({ userId, userName, amount: 0 }));
        const player = await addPlayer(getTestTrackedPlayerTemplate({ isTracked: false }));
        const { id: steveGameId } = await createSteveGame(
            getTestGameTemplate({ playerId: player.id, gameStatus: SteveGameStatus.COMPLETED }),
        );
        await createBet(getTestBetTemplate({ steveGameId, amount: 50, guess: LOSE, result: LOSE }));
        await createBet(getTestBetTemplate({ steveGameId, amount: 50, guess: WIN, result: LOSE }));
        await createBet(getTestBetTemplate({ steveGameId, amount: 50, guess: WIN, result: LOSE }));
        await createBet(getTestBetTemplate({ steveGameId, amount: 20, guess: LOSE, result: LOSE }));
        await createBet(getTestBetTemplate({ steveGameId, userId, amount: 120, guess: WIN, result: LOSE }));
        const interaction = getTestInteraction();
        const spy = sandbox.spy(interaction, 'reply');

        await execute(interaction);

        const [embed] = spy.args[0][0].embeds;
        expect(embed.data.description).to.eq(
            [
                'Parimad panustajaid läbi aegade',
                '```',
                'Nr Nimi   Kasum Seis W/L   %',
                '1. Siim     -30   70 2/2 50%',
                '2. Mihkel  -120    0 0/1  0%',
                '```',
            ].join('\n'),
        );
    });
});
