const { SlashCommandBuilder } = require('discord.js');
const { createGiveaway, endGiveaway } = require('../../systems/giveaway');
const embeds = require('../../utils/embeds');
const db     = require('../../utils/database');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('giveaway').setDescription('מערכת הגרלות')
    .addSubcommand(s => s.setName('start').setDescription('התחל הגרלה')
      .addStringOption(o => o.setName('prize').setDescription('פרס').setRequired(true))
      .addIntegerOption(o => o.setName('duration').setDescription('משך בדקות').setRequired(true))
      .addIntegerOption(o => o.setName('winners').setDescription('זוכים').setRequired(true))
      .addChannelOption(o => o.setName('channel').setDescription('ערוץ'))
    )
    .addSubcommand(s => s.setName('end').setDescription('סיים הגרלה').addStringOption(o => o.setName('id').setDescription('מזהה').setRequired(true)))
    .addSubcommand(s => s.setName('reroll').setDescription('הגרל מחדש').addStringOption(o => o.setName('id').setDescription('מזהה').setRequired(true))),

  async execute(interaction, client) {
    const isStaff = [config.roles.admin, config.roles.mod].some(r => interaction.member.roles.cache.has(r));
    if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });

    const sub = interaction.options.getSubcommand();
    if (sub === 'start') {
      await interaction.deferReply({ ephemeral: true });
      const { id } = await createGiveaway(interaction, { prize: interaction.options.getString('prize'), winners: interaction.options.getInteger('winners'), duration: interaction.options.getInteger('duration') * 60, channel: interaction.options.getChannel('channel') || interaction.channel });
      await interaction.editReply({ embeds: [embeds.success('התחיל!', `מזהה: \`${id}\``)] });
    }
    if (sub === 'end') {
      const row = db.prepare('SELECT * FROM giveaways WHERE id = ?').get(interaction.options.getString('id'));
      if (!row) return interaction.reply({ embeds: [embeds.error('לא נמצא', 'הגרלה לא נמצאה.')], ephemeral: true });
      await endGiveaway(client, row);
      await interaction.reply({ embeds: [embeds.success('הסתיים!', 'הגרלה הסתיימה.')], ephemeral: true });
    }
    if (sub === 'reroll') {
      const row = db.prepare('SELECT * FROM giveaways WHERE id = ?').get(interaction.options.getString('id'));
      if (!row) return interaction.reply({ embeds: [embeds.error('לא נמצא', 'הגרלה לא נמצאה.')], ephemeral: true });
      const parts = JSON.parse(row.participants);
      if (!parts.length) return interaction.reply({ embeds: [embeds.warning('ריק', 'אין משתתפים.')], ephemeral: true });
      const winner = parts[Math.floor(Math.random() * parts.length)];
      await interaction.reply({ embeds: [embeds.success('🎉 Reroll!', `הזוכה: <@${winner}>! מזל טוב!`)] });
    }
  },
};
