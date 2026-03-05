const { EmbedBuilder } = require('discord.js');
const { colors } = require('../../config/config');

module.exports = {
  primary:  (title, desc) => new EmbedBuilder().setTitle(title).setDescription(desc).setColor(colors.primary).setTimestamp(),
  success:  (title, desc) => new EmbedBuilder().setTitle(`✅ ${title}`).setDescription(desc).setColor(colors.success).setTimestamp(),
  error:    (title, desc) => new EmbedBuilder().setTitle(`❌ ${title}`).setDescription(desc).setColor(colors.error).setTimestamp(),
  warning:  (title, desc) => new EmbedBuilder().setTitle(`⚠️ ${title}`).setDescription(desc).setColor(colors.warning).setTimestamp(),
  info:     (title, desc) => new EmbedBuilder().setTitle(`ℹ️ ${title}`).setDescription(desc).setColor(colors.info).setTimestamp(),
  mod:      (title, desc) => new EmbedBuilder().setTitle(`🔨 ${title}`).setDescription(desc).setColor(colors.purple).setTimestamp(),
  gold:     (title, desc) => new EmbedBuilder().setTitle(title).setDescription(desc).setColor(colors.gold).setTimestamp(),
};
