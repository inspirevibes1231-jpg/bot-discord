const { SlashCommandBuilder } = require('discord.js');
const { submitVouch } = require('../../systems/reviews');

module.exports = {
  data: new SlashCommandBuilder().setName('vouch').setDescription('כתוב ביקורת על שירות שרכשת')
    .addIntegerOption(o => o.setName('stars').setDescription('דירוג (1-5)').setRequired(true).setMinValue(1).setMaxValue(5))
    .addStringOption(o => o.setName('comment').setDescription('תגובה').setRequired(true)),

  async execute(interaction, client) {
    const stars   = interaction.options.getInteger('stars');
    const comment = interaction.options.getString('comment');
    await submitVouch(interaction, stars, comment, client);
  },
};
