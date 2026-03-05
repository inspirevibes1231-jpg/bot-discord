const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('automod').setDescription('הגדרות אוטומוד (אדמין)')
    .addSubcommand(s => s.setName('status').setDescription('הצג מצב מערכות אוטומוד'))
    .addSubcommand(s => s.setName('antispam').setDescription('אנטי-ספאם')
      .addBooleanOption(o => o.setName('enabled').setDescription('פעיל?').setRequired(true))
    )
    .addSubcommand(s => s.setName('antilink').setDescription('אנטי-לינק')
      .addBooleanOption(o => o.setName('enabled').setDescription('פעיל?').setRequired(true))
    )
    .addSubcommand(s => s.setName('antiprofanity').setDescription('אנטי-קללות')
      .addBooleanOption(o => o.setName('enabled').setDescription('פעיל?').setRequired(true))
    )
    .addSubcommand(s => s.setName('antinuke').setDescription('אנטי-ניוק')
      .addBooleanOption(o => o.setName('enabled').setDescription('פעיל?').setRequired(true))
    ),

  async execute(interaction) {
    const isAdmin = interaction.member.roles.cache.has(config.roles.admin);
    if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });

    const sub = interaction.options.getSubcommand();
    const am  = config.automod;

    if (sub === 'status') {
      const embed = new EmbedBuilder()
        .setTitle('🛡️ מצב אוטומוד')
        .setColor(config.colors.primary)
        .addFields(
          { name: '🚫 אנטי-ספאם',    value: am.antispam.enabled    ? `✅ פעיל (${am.antispam.maxMessages} הודעות/${am.antispam.timeWindow/1000}ש' → ${am.antispam.action})` : '❌ כבוי', inline: false },
          { name: '🔗 אנטי-לינק',    value: am.antilink.enabled    ? `✅ פעיל (${am.antilink.action})` : '❌ כבוי', inline: false },
          { name: '🤬 אנטי-קללות',   value: am.antiprofanity.enabled ? `✅ פעיל (${am.antiprofanity.words.length} מילים → ${am.antiprofanity.action})` : '❌ כבוי', inline: false },
          { name: '💣 אנטי-ניוק',    value: am.antinuke.enabled    ? `✅ פעיל (${am.antinuke.maxBans} bans/${am.antinuke.timeWindow/1000}ש' → ${am.antinuke.action})` : '❌ כבוי', inline: false },
        ).setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // עדכון דינמי (רק בזיכרון — לשמירה קבועה יש לערוך config.js)
    const val = interaction.options.getBoolean('enabled');
    const map = { antispam: 'antispam', antilink: 'antilink', antiprofanity: 'antiprofanity', antinuke: 'antinuke' };
    if (map[sub]) {
      config.automod[map[sub]].enabled = val;
      return interaction.reply({ embeds: [embeds.success('עודכן!', `${sub}: ${val ? '✅ פעיל' : '❌ כבוי'}\n⚠️ לשמירה קבועה, ערוך \`config/config.js\``)], ephemeral: true });
    }
  },
};
