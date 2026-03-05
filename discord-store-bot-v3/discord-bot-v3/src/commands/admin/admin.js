const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const db       = require('../../utils/database');
const embeds   = require('../../utils/embeds');
const config   = require('../../../config/config');
const { exportAll, exportByCategory } = require('../../systems/exporter');

module.exports = {
  data: new SlashCommandBuilder().setName('admin').setDescription('פקודות אדמין')
    .addSubcommand(s => s.setName('stats').setDescription('סטטיסטיקות מכירות'))
    .addSubcommand(s => s.setName('blacklist').setDescription('חסום משתמש')
      .addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('סיבה').setRequired(true))
    )
    .addSubcommand(s => s.setName('unblacklist').setDescription('הסר חסימה')
      .addUserOption(o => o.setName('user').setDescription('משתמש').setRequired(true))
    )
    .addSubcommand(s => s.setName('blacklistlist').setDescription('רשימת חסומים'))
    .addSubcommand(s => s.setName('export').setDescription('ייצא עסקאות לאקסל')
      .addStringOption(o => o.setName('type').setDescription('סוג').setRequired(true).addChoices({ name: 'הכל', value: 'all' }, { name: 'לפי קטגוריה', value: 'category' }))
      .addStringOption(o => o.setName('category').setDescription('שם קטגוריה (אם בחרת לפי קטגוריה)'))
    ),

  async execute(interaction, client) {
    const isAdmin = interaction.member.roles.cache.has(config.roles.admin);
    if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });

    const sub = interaction.options.getSubcommand();

    // ── Stats ──────────────────────────────────────────────────
    if (sub === 'stats') {
      const total      = db.prepare('SELECT COUNT(*) as c, SUM(amount) as rev FROM transactions').get();
      const byCategory = db.prepare('SELECT product_id, COUNT(*) as cnt, SUM(amount) as rev FROM transactions GROUP BY product_id').all();
      const openTickets= db.prepare('SELECT COUNT(*) as c FROM tickets WHERE status = ?').get('open').c;
      const totalReviews= db.prepare('SELECT COUNT(*) as c, AVG(stars) as avg FROM reviews').get();
      const thisMonth  = db.prepare('SELECT COUNT(*) as c, SUM(amount) as rev FROM transactions WHERE created_at > ?').get(Math.floor(Date.now()/1000) - 30*86400);

      const embed = new EmbedBuilder()
        .setTitle(`📊 סטטיסטיקות — ${config.store.name}`)
        .setColor(config.colors.gold)
        .addFields(
          { name: '💰 סה"כ הכנסות',    value: `${config.store.currency}${total.rev || 0}`, inline: true },
          { name: '📦 עסקאות',          value: `${total.c}`, inline: true },
          { name: '🎫 פניות פתוחות',    value: `${openTickets}`, inline: true },
          { name: '📅 הכנסה החודש',     value: `${config.store.currency}${thisMonth.rev || 0} (${thisMonth.c} עסקאות)`, inline: true },
          { name: '⭐ ממוצע ביקורות',   value: `${totalReviews.avg ? totalReviews.avg.toFixed(1) : 'N/A'}/5 (${totalReviews.c})`, inline: true },
          { name: '\u200b', value: '\u200b', inline: true },
          { name: '📂 לפי קטגוריה', value: byCategory.length
            ? byCategory.map(r => `\`${r.product_id}\` — ${r.cnt} עסקאות | ${config.store.currency}${r.rev || 0}`).join('\n')
            : 'אין נתונים' },
        )
        .setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ── Blacklist ──────────────────────────────────────────────
    if (sub === 'blacklist') {
      const user   = interaction.options.getUser('user');
      const reason = interaction.options.getString('reason');
      db.prepare('INSERT OR REPLACE INTO blacklist (user_id, reason, added_by) VALUES (?,?,?)').run(user.id, reason, interaction.user.id);
      // תן תפקיד blacklisted אם קיים
      const member = interaction.guild.members.cache.get(user.id);
      if (member && config.roles.blacklisted !== 'ROLE_ID') await member.roles.add(config.roles.blacklisted).catch(() => {});
      return interaction.reply({ embeds: [embeds.error('חסום!', `${user.tag} נחסם.\n**סיבה:** ${reason}`)], ephemeral: true });
    }

    if (sub === 'unblacklist') {
      const user = interaction.options.getUser('user');
      db.prepare('DELETE FROM blacklist WHERE user_id = ?').run(user.id);
      const member = interaction.guild.members.cache.get(user.id);
      if (member && config.roles.blacklisted !== 'ROLE_ID') await member.roles.remove(config.roles.blacklisted).catch(() => {});
      return interaction.reply({ embeds: [embeds.success('הוסרה חסימה!', `${user.tag} שוחרר.`)], ephemeral: true });
    }

    if (sub === 'blacklistlist') {
      const list = db.prepare('SELECT * FROM blacklist ORDER BY added_at DESC').all();
      if (!list.length) return interaction.reply({ embeds: [embeds.info('בלאקליסט', 'רשימה ריקה.')], ephemeral: true });
      const text = list.map(b => `<@${b.user_id}> — ${b.reason} (<@${b.added_by}>)`).join('\n');
      return interaction.reply({ embeds: [embeds.error(`🚫 בלאקליסט (${list.length})`, text)], ephemeral: true });
    }

    // ── Export ─────────────────────────────────────────────────
    if (sub === 'export') {
      await interaction.deferReply({ ephemeral: true });
      const type     = interaction.options.getString('type');
      const category = interaction.options.getString('category');
      try {
        const filepath = type === 'all' ? await exportAll() : await exportByCategory(category);
        const attachment = new AttachmentBuilder(filepath);
        await interaction.editReply({ content: '✅ קובץ Excel מוכן!', files: [attachment] });
      } catch (e) {
        await interaction.editReply({ embeds: [embeds.error('שגיאה', e.message)] });
      }
    }
  },
};
