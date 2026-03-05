const { SlashCommandBuilder } = require('discord.js');
const { handleTicketClose } = require('../../systems/tickets');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('close').setDescription('סגור פנייה ורשום את פרטי העסקה (צוות בלבד)'),
  async execute(interaction, client) {
    const isStaff = [config.roles.admin, config.roles.mod, config.roles.support].some(r => interaction.member.roles.cache.has(r));
    if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות יכול לסגור פניות.')], ephemeral: true });
    await handleTicketClose(interaction, client);
  },
};
