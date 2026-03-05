const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('pay').setDescription('יצירת בקשת תשלום ללקוח (בתוך טיקט בלבד)')
    .addIntegerOption(o => o.setName('amount').setDescription('סכום').setRequired(true))
    .addStringOption(o => o.setName('method').setDescription('אמצעי תשלום').setRequired(true)
      .addChoices({ name: 'PayPal', value: 'paypal' }, { name: 'Bit', value: 'bit' }, { name: 'העברה בנקאית', value: 'bank' }))
    .addStringOption(o => o.setName('description').setDescription('פירוט')),

  async execute(interaction, client) {
    const isStaff = [config.roles.admin, config.roles.mod, config.roles.support].some(r => interaction.member.roles.cache.has(r));
    if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });

    const amount      = interaction.options.getInteger('amount');
    const method      = interaction.options.getString('method');
    const description = interaction.options.getString('description') || 'שירות';

    const methodDetails = {
      paypal: { name: 'PayPal', emoji: '💙', instructions: `שלח \`${config.store.currency}${amount}\` לכתובת PayPal:\n\`${config.store.paypalEmail}\`\nבהערה: \`${description}\`` },
      bit:    { name: 'Bit',    emoji: '📱', instructions: `שלח \`${config.store.currency}${amount}\` דרך אפליקציית Bit.\nלאחר התשלום, שלח צילום מסך כאן.` },
      bank:   { name: 'העברה',  emoji: '🏦', instructions: `בצע העברה בנקאית על סך \`${config.store.currency}${amount}\`.\nפרטי חשבון ישלחו ב-DM.` },
    };

    const md = methodDetails[method];
    const embed = new EmbedBuilder()
      .setTitle(`${md.emoji} בקשת תשלום — ${config.store.currency}${amount}`)
      .setColor(config.colors.gold)
      .addFields(
        { name: '💰 סכום',          value: `${config.store.currency}${amount}`, inline: true },
        { name: '💳 אמצעי תשלום',   value: md.name, inline: true },
        { name: '📝 עבור',           value: description, inline: true },
        { name: '📋 הוראות תשלום',  value: md.instructions },
      )
      .setFooter({ text: `${config.store.name} — לאחר תשלום, הודע לנו כאן.` })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('✅ שילמתי').setCustomId(`payment_confirm:${amount}:${method}`).setStyle(ButtonStyle.Success),
    );

    await interaction.reply({ embeds: [embed], components: [row] });
  },
};
