import { ChatInputCommandInteraction, EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import lodash from 'lodash';
import { getAllBalances, getAllCurrency } from '../../../../database/queries/balance.query.ts';
import { getBetsWinLossCount, getUserBets } from '../../../../database/queries/bets.query.ts';
import { log } from '../../../../tools/logger.ts';
import Bluebird from 'bluebird';
import { getUserProfit } from '../../../bet.service.ts';

const MAX_NAME_LENGTH = 14;

export const leaderboard = {
    data: new SlashCommandBuilder().setName('leaderboard').setDescription('Vaata, kui palju on muumimünte ringluses!'),
    execute: async (interaction: ChatInputCommandInteraction) => {
        const amount = await getAllCurrency();
        const activePlayersBalances = await getAllBalances();

        const playerBets = await getBetsWinLossCount();
        if (!activePlayersBalances.length) {
            await interaction.reply({
                content: `Muumiorus pole praegu aktiivseid muumisid, proovi hiljem uuesti!`,
                components: [],
                flags: MessageFlags.Ephemeral,
            });
            return;
        }
        if (lodash.sumBy(playerBets.betWins, 'count') === 0 && lodash.sumBy(playerBets.betLosses, 'count') === 0) {
            await interaction.reply({
                components: [],
                content: `Hetkel ei ole lõpetatud panuseid`,
                flags: MessageFlags.Ephemeral,
            });
            return;
        }
        const rows = await Bluebird.map(
            activePlayersBalances,
            async (balance, index) => {
                const profit = getUserProfit(await getUserBets(balance.userId));
                const wins = playerBets.betWins.find((win) => {
                    return balance.userId === win.user_id;
                });
                const losses = playerBets.betLosses.find((loss) => {
                    return balance.userId === loss.user_id;
                });
                const winCount = Number(wins?.count) || 0;
                const lossCount = Number(losses?.count) || 0;
                const totalCount = winCount + lossCount;
                const percentage = totalCount ? Math.floor((winCount / totalCount) * 100) : 0;
                log(`User: ${balance.userName}: Win rate% ${percentage}%`);
                return [
                    `${index + 1}.`,
                    lodash.truncate(balance.userName, { length: MAX_NAME_LENGTH, omission: '…' }),
                    `${profit}`,
                    `${balance.amount}`,
                    `${winCount}/${lossCount}`,
                    `${percentage}%`,
                ];
            },
            { concurrency: 5 },
        );
        const table = formatTable([['Nr', 'Nimi', 'Kasum', 'Seis', 'W/L', '%'], ...rows]);
        const leaderboard = new EmbedBuilder()
            .setColor(0x0099ff)
            .setTitle(':trophy: | Edetabel')
            .setAuthor({ name: `Väike Muum vaatas oma andmed üle:` })
            .setDescription(`Parimad panustajaid läbi aegade\n\`\`\`\n${table}\n\`\`\``)
            .setTimestamp()
            .setFooter({ text: `Hetkel on ringluses ${amount.sum} muumimünti.` });

        await interaction.reply({
            embeds: [leaderboard],
            flags: MessageFlags.Ephemeral,
        });
    },
};

// Rows are only guaranteed to line up in a monospace code block, embed fields can have different line heights
function formatTable(rows: string[][]) {
    const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));
    return rows
        .map((row) => {
            return row
                .map((cell, column) => (column < 2 ? cell.padEnd(widths[column]) : cell.padStart(widths[column])))
                .join(' ');
        })
        .join('\n');
}
