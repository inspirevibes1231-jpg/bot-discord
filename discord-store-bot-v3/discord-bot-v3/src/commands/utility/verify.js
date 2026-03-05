const { SlashCommandBuilder } = require('discord.js');
const { sendVerifyPanel } = require('../../systems/verify');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('verify').setDescription('מערכת אימות')
    .addSubcommand(s => s.setName('panel').setDescription('שלח פאנל אימות')),
  async execute(interaction) {
    if (!interaction.member.roles.cache.has(config.roles.admin)) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });
    await sendVerifyPanel(interaction.channel);
    await interaction.reply({ embeds: [embeds.success('נשלח!', 'פאנל האימות נשלח.')], ephemeral: true });
  },
};
