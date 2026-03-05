const { SlashCommandBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const embeds = require('../../utils/embeds');
const config = require('../../../config/config');

const LOG_CHANNELS = [
  { key: 'modLogs',      name: '📋│mod-logs' },
  { key: 'joinLogs',     name: '📥│join-logs' },
  { key: 'leaveLogs',    name: '📤│leave-logs' },
  { key: 'messageLogs',  name: '✏️│message-logs' },
  { key: 'voiceLogs',    name: '🔊│voice-logs' },
  { key: 'roleLogs',     name: '🏷️│role-logs' },
  { key: 'serverLogs',   name: '🖥️│server-logs' },
  { key: 'ticketLogs',   name: '🎫│ticket-logs' },
  { key: 'verifyLogs',   name: '🔐│verify-logs' },
  { key: 'automodLogs',  name: '🤖│automod-logs' },
  { key: 'masterLog',    name: '💼│master-log' },
  { key: 'logsDesign',   name: '🎨│logs-design' },
  { key: 'logsBots',     name: '🤖│logs-bots' },
  { key: 'logsWebsite',  name: '🌐│logs-website' },
  { key: 'logsBanners',  name: '📱│logs-banners' },
  { key: 'orders',       name: '📦│orders' },
  { key: 'reviews',      name: '⭐│reviews' },
];

module.exports = {
  data: new SlashCommandBuilder().setName('logs').setDescription('מערכת לוגים')
    .addSubcommand(s => s.setName('setup').setDescription('צור קטגוריית לוגים מלאה אוטומטית'))
    .addSubcommand(s => s.setName('info').setDescription('הצג מצב ערוצי לוגים')),

  async execute(interaction) {
    const isAdmin = interaction.member.permissions.has(PermissionsBitField.Flags.Administrator) || interaction.member.roles.cache.has(config.roles.admin);
    if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });

    const sub = interaction.options.getSubcommand();

    if (sub === 'setup') {
      await interaction.deferReply({ ephemeral: true });
      const category = await interaction.guild.channels.create({
        name: '📋 LOGS',
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: config.roles.admin,   allow: [PermissionsBitField.Flags.ViewChannel] },
          { id: config.roles.mod,     allow: [PermissionsBitField.Flags.ViewChannel] },
        ],
      });

      const created = [];
      for (const log of LOG_CHANNELS) {
        const ch = await interaction.guild.channels.create({
          name: log.name, type: ChannelType.GuildText, parent: category.id,
          permissionOverwrites: [
            { id: interaction.guild.id, deny:  [PermissionsBitField.Flags.ViewChannel] },
            { id: config.roles.admin,   allow: [PermissionsBitField.Flags.ViewChannel] },
            { id: config.roles.mod,     allow: [PermissionsBitField.Flags.ViewChannel] },
          ],
        });
        created.push(`**${log.name}** → \`${ch.id}\``);
      }

      await interaction.editReply({ embeds: [embeds.success(`נוצרו ${created.length} ערוצים!`, created.join('\n') + '\n\n⚠️ העתק את ה-IDs ל-`config/config.js` והפעל מחדש את הבוט.')] });
    }

    if (sub === 'info') {
      const lines = LOG_CHANNELS.map(l => {
        const id = config.channels[l.key];
        return `**${l.name}:** ${id && id !== 'CHANNEL_ID' ? `<#${id}>` : '❌ לא מוגדר'}`;
      }).join('\n');
      await interaction.reply({ embeds: [embeds.info('ערוצי לוגים', lines)], ephemeral: true });
    }
  },
};
