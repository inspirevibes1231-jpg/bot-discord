const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, openEditModal } = require('../../systems/embedSystem');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('embed').setDescription('מערכת Embed')
    .addSubcommand(s => s.setName('create').setDescription('צור embed')
      .addStringOption(o => o.setName('title').setDescription('כותרת').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('תיאור').setRequired(true))
      .addStringOption(o => o.setName('color').setDescription('צבע hex'))
      .addStringOption(o => o.setName('footer').setDescription('Footer'))
      .addStringOption(o => o.setName('image').setDescription('תמונה URL'))
      .addChannelOption(o => o.setName('channel').setDescription('ערוץ'))
    )
    .addSubcommand(s => s.setName('edit').setDescription('ערוך embed').addStringOption(o => o.setName('id').setDescription('מזהה').setRequired(true))),

  async execute(interaction, client) {
    const isStaff = [config.roles.admin, config.roles.mod].some(r => interaction.member.roles.cache.has(r));
    if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });

    const sub = interaction.options.getSubcommand();
    if (sub === 'create') {
      await interaction.deferReply({ ephemeral: true });
      const { id } = await createEmbed(interaction, {
        title: interaction.options.getString('title'), description: interaction.options.getString('description'),
        color: interaction.options.getString('color'), footer: interaction.options.getString('footer'),
        image: interaction.options.getString('image'), channel: interaction.options.getChannel('channel') || interaction.channel,
      });
      await interaction.editReply({ embeds: [embeds.success('נוצר!', `מזהה: \`${id}\``)] });
    }
    if (sub === 'edit') await openEditModal(interaction, interaction.options.getString('id'));
  },
};
