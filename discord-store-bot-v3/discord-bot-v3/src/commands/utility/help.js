const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../../../config/config');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('רשימת כל הפקודות'),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle(`📖 כל הפקודות — ${config.store.name}`)
      .setColor(config.colors.primary)
      .setTimestamp()
      .setFooter({ text: `${config.store.name} • Slash Commands V3` })
      .addFields(
        { name: '🛒 מוצרים',        value: '`/products list` — קטלוג\n`/products add/edit/stock/delete` — ניהול מוצרים (אדמין)' },
        { name: '📩 פניות',          value: '`/ticket panel` — שלח פאנל\n`/ticket add/remove` — ניהול משתמשים בפנייה\n`/close` — סגור + רשום עסקה\n`/pay [amount] [method]` — בקשת תשלום' },
        { name: '⭐ ביקורות',        value: '`/vouch [stars] [comment]` — כתוב ביקורת (רק לאחר רכישה)' },
        { name: '🖼️ Embed',          value: '`/embed create` — צור embed עם כפתור מלאי\n`/embed edit [id]` — ערוך embed' },
        { name: '🎉 הגרלות',         value: '`/giveaway start/end/reroll`' },
        { name: '🔨 מודרייישן',      value: '`/mod ban/unban/kick/timeout/untimeout`\n`/mod warn/warnings/clearwarnings`\n`/mod purge/slowmode/lock/unlock/cases`' },
        { name: '🛡️ אוטומוד',        value: '`/automod status` — מצב מערכות\n`/automod antispam/antilink/antiprofanity/antinuke` — הפעל/כבה' },
        { name: '📊 אדמין',          value: '`/admin stats` — סטטיסטיקות מכירות\n`/admin blacklist/unblacklist/blacklistlist`\n`/admin export all/category` — ייצוא לאקסל' },
        { name: '📋 לוגים',          value: '`/logs setup` — צור 17 ערוצי לוגים\n`/logs info` — מצב ערוצים' },
        { name: '🔐 אימות',          value: '`/verify panel` — פאנל אימות מבוסס אתר' },
        { name: '❓ עזרה',           value: '`/help` — הצג הודעה זו' },
      );
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
