const { SlashCommandBuilder } = require('discord.js');
const db      = require('../../utils/database');
const embeds  = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const config  = require('../../../config/config');

function parseDuration(str) {
  if (!str) return null;
  const m = str.match(/^(\d+)(s|m|h|d)$/);
  if (!m) return null;
  return parseInt(m[1]) * { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
}

module.exports = {
  data: new SlashCommandBuilder().setName('mod').setDescription('מודרייישן')
    .addSubcommand(s => s.setName('ban').setDescription('באן').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('סיבה')))
    .addSubcommand(s => s.setName('unban').setDescription('הסר באן').addStringOption(o => o.setName('userid').setDescription('ID').setRequired(true)))
    .addSubcommand(s => s.setName('kick').setDescription('קיק').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('סיבה')))
    .addSubcommand(s => s.setName('timeout').setDescription('טיימאאוט').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)).addStringOption(o => o.setName('duration').setDescription('10m/1h/1d').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('סיבה')))
    .addSubcommand(s => s.setName('untimeout').setDescription('הסר טיימאאוט').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)))
    .addSubcommand(s => s.setName('warn').setDescription('אזהרה').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('סיבה').setRequired(true)))
    .addSubcommand(s => s.setName('warnings').setDescription('אזהרות').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)))
    .addSubcommand(s => s.setName('clearwarnings').setDescription('מחק אזהרות').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true)))
    .addSubcommand(s => s.setName('purge').setDescription('מחק הודעות').addIntegerOption(o => o.setName('amount').setDescription('כמות 1-100').setRequired(true).setMinValue(1).setMaxValue(100)))
    .addSubcommand(s => s.setName('slowmode').setDescription('Slowmode').addIntegerOption(o => o.setName('seconds').setDescription('שניות').setRequired(true).setMinValue(0).setMaxValue(21600)))
    .addSubcommand(s => s.setName('lock').setDescription('נעל ערוץ'))
    .addSubcommand(s => s.setName('unlock').setDescription('שחרר ערוץ'))
    .addSubcommand(s => s.setName('cases').setDescription('היסטוריית קייסים').addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true))),

  async execute(interaction, client) {
    const isMod = [config.roles.admin, config.roles.mod].some(r => interaction.member.roles.cache.has(r));
    if (!isMod) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק מודרייטורים.')], ephemeral: true });

    const sub    = interaction.options.getSubcommand();
    const reason = interaction.options.getString('reason') || 'לא צוינה סיבה';
    const guild  = interaction.guild;

    const logCase = (userId, action, dur = null) =>
      db.prepare('INSERT INTO mod_cases (guild_id, user_id, mod_id, action, reason, duration) VALUES (?,?,?,?,?,?)').run(guild.id, userId, interaction.user.id, action, reason, dur);

    if (sub === 'ban') {
      const t = interaction.options.getMember('user');
      await t.ban({ reason }); logCase(t.id, 'ban');
      await interaction.reply({ embeds: [embeds.mod('באן', `${t.user.tag}\n**סיבה:** ${reason}`)] });
      await sendLog(client, 'mod', embeds.mod(`🔨 באן | ${t.user.tag}`, `מאת: ${interaction.user.tag}\n${reason}`));
    }
    else if (sub === 'unban') {
      const id = interaction.options.getString('userid');
      await guild.members.unban(id, reason).catch(() => {});
      await interaction.reply({ embeds: [embeds.success('הבאן הוסר', `<@${id}>`)] });
    }
    else if (sub === 'kick') {
      const t = interaction.options.getMember('user');
      await t.kick(reason); logCase(t.id, 'kick');
      await interaction.reply({ embeds: [embeds.mod('קיק', `${t.user.tag}\n**סיבה:** ${reason}`)] });
      await sendLog(client, 'mod', embeds.mod(`👢 קיק | ${t.user.tag}`, `מאת: ${interaction.user.tag}\n${reason}`));
    }
    else if (sub === 'timeout') {
      const t = interaction.options.getMember('user');
      const dur = parseDuration(interaction.options.getString('duration'));
      if (!dur) return interaction.reply({ embeds: [embeds.error('שגיאה', 'פורמט: 10m / 1h / 1d')], ephemeral: true });
      await t.timeout(dur, reason); logCase(t.id, 'timeout', interaction.options.getString('duration'));
      await interaction.reply({ embeds: [embeds.mod('טיימאאוט', `${t.user.tag}\n**משך:** ${interaction.options.getString('duration')}\n**סיבה:** ${reason}`)] });
    }
    else if (sub === 'untimeout') {
      const t = interaction.options.getMember('user');
      await t.timeout(null);
      await interaction.reply({ embeds: [embeds.success('הוסר', `${t.user.tag} שוחרר.`)] });
    }
    else if (sub === 'warn') {
      const t = interaction.options.getMember('user');
      db.prepare('INSERT INTO warnings (guild_id, user_id, mod_id, reason) VALUES (?,?,?,?)').run(guild.id, t.id, interaction.user.id, reason);
      const cnt = db.prepare('SELECT COUNT(*) as c FROM warnings WHERE guild_id = ? AND user_id = ?').get(guild.id, t.id).c;
      await interaction.reply({ embeds: [embeds.warning('אזהרה', `${t.user.tag} — #${cnt}\n**סיבה:** ${reason}`)] });
      await sendLog(client, 'mod', embeds.warning(`⚠️ אזהרה #${cnt} | ${t.user.tag}`, `${reason}\nמאת: ${interaction.user.tag}`));
      t.send({ embeds: [embeds.warning('קיבלת אזהרה', `**שרת:** ${guild.name}\n**סיבה:** ${reason}`)] }).catch(() => {});
    }
    else if (sub === 'warnings') {
      const t = interaction.options.getMember('user');
      const ws = db.prepare('SELECT * FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC').all(guild.id, t.id);
      if (!ws.length) return interaction.reply({ embeds: [embeds.info('אזהרות', `ל-${t.user.tag} אין אזהרות.`)], ephemeral: true });
      const list = ws.map((w, i) => `**${i+1}.** ${w.reason} — <@${w.mod_id}>`).join('\n');
      await interaction.reply({ embeds: [embeds.warning(`אזהרות ${t.user.tag} (${ws.length})`, list)], ephemeral: true });
    }
    else if (sub === 'clearwarnings') {
      const t = interaction.options.getMember('user');
      db.prepare('DELETE FROM warnings WHERE guild_id = ? AND user_id = ?').run(guild.id, t.id);
      await interaction.reply({ embeds: [embeds.success('נמחקו', `אזהרות ${t.user.tag} נמחקו.`)], ephemeral: true });
    }
    else if (sub === 'purge') {
      await interaction.deferReply({ ephemeral: true });
      const del = await interaction.channel.bulkDelete(interaction.options.getInteger('amount'), true);
      await interaction.editReply({ embeds: [embeds.success('נמחקו', `${del.size} הודעות נמחקו.`)] });
      await sendLog(client, 'mod', embeds.warning('🗑️ Purge', `<#${interaction.channel.id}> — ${del.size} הודעות\nמאת: ${interaction.user.tag}`));
    }
    else if (sub === 'slowmode') {
      const sec = interaction.options.getInteger('seconds');
      await interaction.channel.setRateLimitPerUser(sec);
      await interaction.reply({ embeds: [embeds.success('Slowmode', sec === 0 ? 'בוטל.' : `הוגדר ל-${sec}ש'.`)] });
    }
    else if (sub === 'lock') {
      await interaction.channel.permissionOverwrites.edit(guild.id, { SendMessages: false });
      await interaction.reply({ embeds: [embeds.error('🔒 ננעל', `נעל: ${interaction.user.tag}`)] });
    }
    else if (sub === 'unlock') {
      await interaction.channel.permissionOverwrites.edit(guild.id, { SendMessages: null });
      await interaction.reply({ embeds: [embeds.success('🔓 שוחרר', `שחרר: ${interaction.user.tag}`)] });
    }
    else if (sub === 'cases') {
      const t  = interaction.options.getMember('user');
      const cs = db.prepare('SELECT * FROM mod_cases WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 10').all(guild.id, t.id);
      if (!cs.length) return interaction.reply({ embeds: [embeds.info('קייסים', 'אין קייסים.')], ephemeral: true });
      const list = cs.map(c => `**#${c.id}** ${c.action} — ${c.reason}`).join('\n');
      await interaction.reply({ embeds: [embeds.mod(`קייסים — ${t.user.tag}`, list)], ephemeral: true });
    }
  },
};
