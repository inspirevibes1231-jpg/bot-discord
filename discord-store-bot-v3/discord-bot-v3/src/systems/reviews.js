const { EmbedBuilder } = require('discord.js');
const db      = require('../utils/database');
const embeds  = require('../utils/embeds');
const config  = require('../../config/config');
const { sendLog } = require('../utils/logger');

async function submitVouch(interaction, stars, comment, client) {
  // בדיקת תפקיד pendingReview
  const hasPending = interaction.member.roles.cache.has(config.roles.pendingReview);
  if (!hasPending) {
    return interaction.reply({ embeds: [embeds.error('לא זכאי', 'ביקורת ניתן לכתוב רק לאחר רכישה.')], ephemeral: true });
  }

  // בדיקת ביקורת קיימת
  const pending = db.prepare('SELECT * FROM pending_reviews WHERE user_id = ?').get(interaction.user.id);
  if (!pending) return interaction.reply({ embeds: [embeds.error('שגיאה', 'לא נמצאה רכישה.')], ephemeral: true });

  if (stars < 1 || stars > 5) return interaction.reply({ embeds: [embeds.error('שגיאה', 'דירוג חייב להיות בין 1 ל-5.')], ephemeral: true });

  // שמירת ביקורת
  db.prepare('INSERT INTO reviews (user_id, product_id, transaction_id, stars, comment) VALUES (?,?,?,?,?)')
    .run(interaction.user.id, pending.product_id, pending.transaction_id, stars, comment);

  // הסרת תפקיד pendingReview
  await interaction.member.roles.remove(config.roles.pendingReview).catch(() => {});
  db.prepare('DELETE FROM pending_reviews WHERE user_id = ?').run(interaction.user.id);

  // ממוצע כוכבים
  const stats = db.prepare('SELECT AVG(stars) as avg, COUNT(*) as total FROM reviews').get();
  const avgStars = stats.avg ? stats.avg.toFixed(1) : '5.0';

  const starsDisplay = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);

  const reviewEmbed = new EmbedBuilder()
    .setTitle('⭐ ביקורת חדשה')
    .setColor(config.colors.gold)
    .setThumbnail(interaction.user.displayAvatarURL())
    .addFields(
      { name: '👤 לקוח',   value: `${interaction.user.tag}`, inline: true },
      { name: '⭐ דירוג',  value: starsDisplay, inline: true },
      { name: '📊 ממוצע',  value: `${avgStars}/5.0 (${stats.total} ביקורות)`, inline: true },
      { name: '💬 תגובה', value: comment || 'ללא תגובה' },
    ).setTimestamp();

  // שלח לערוץ ביקורות
  const reviewCh = interaction.guild.channels.cache.get(config.channels.reviews);
  if (reviewCh) await reviewCh.send({ embeds: [reviewEmbed] });

  await interaction.reply({ embeds: [embeds.success('תודה!', 'הביקורת שלך נרשמה 🙏')], ephemeral: true });
}

module.exports = { submitVouch };
