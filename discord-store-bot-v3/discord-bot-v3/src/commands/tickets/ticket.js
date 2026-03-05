const { SlashCommandBuilder } = require('discord.js');
const { sendTicketPanel } = require('../../systems/tickets');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('ticket').setDescription('מערכת פניות')
    .addSubcommand(s => s.setName('panel').setDescription('שלח פאנל פניות לערוץ זה'))
    .addSubcommand(s => s.setName('add').setDescription('הוסף משתמש לפנייה הנוכחית').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('הסר משתמש מהפנייה').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true))),

  async execute(interaction, client) {
    const isStaff = [config.roles.admin, config.roles.mod, config.roles.support].some(r => interaction.member.roles.cache.has(r));
    const sub = interaction.options.getSubcommand();

    if (sub === 'panel') {
      if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });
      await sendTicketPanel(interaction.channel);
      return interaction.reply({ embeds: [embeds.success('נשלח!', 'פאנל הפניות נשלח.')], ephemeral: true });
    }
    if (sub === 'add') {
      if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });
      const user = interaction.options.getUser('user');
      await interaction.channel.permissionOverwrites.create(user.id, { ViewChannel: true, SendMessages: true });
      return interaction.reply({ embeds: [embeds.success('נוסף!', `<@${user.id}> נוסף לפנייה.`)], ephemeral: true });
    }
    if (sub === 'remove') {
      if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });
      const user = interaction.options.getUser('user');
      await interaction.channel.permissionOverwrites.delete(user.id).catch(() => {});
      return interaction.reply({ embeds: [embeds.success('הוסר!', `<@${user.id}> הוסר מהפנייה.`)], ephemeral: true });
    }
  },
};
