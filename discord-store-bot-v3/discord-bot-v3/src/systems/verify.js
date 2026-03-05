const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db      = require('../utils/database');
const embeds  = require('../utils/embeds');
const { sendLog } = require('../utils/logger');
const config  = require('../../config/config');
const jwt     = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const BASE_URL   = process.env.BASE_URL   || `http://localhost:${process.env.WEB_PORT || 3000}`;

async function sendVerifyPanel(channel) {
  const embed = new EmbedBuilder()
    .setTitle('🔐 אימות חשבון')
    .setDescription('לחץ על הכפתור למטה כדי לאמת את חשבונך ולקבל גישה לשרת.')
    .setColor(config.colors.primary).setTimestamp();
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('verify_start').setLabel('אמת חשבון 🔐').setStyle(ButtonStyle.Success)
  );
  await channel.send({ embeds: [embed], components: [row] });
}

async function handleVerifyButton(interaction, client) {
  const existing = db.prepare('SELECT * FROM verify_tokens WHERE user_id = ? AND guild_id = ? AND used = 0').get(interaction.user.id, interaction.guildId);
  if (existing) {
    return interaction.reply({ embeds: [embeds.info('קישור קיים', `[לחץ לאימות](${BASE_URL}/verify?token=${existing.token})\nתקף ל-10 דקות`)], ephemeral: true });
  }
  const token = jwt.sign({ userId: interaction.user.id, guildId: interaction.guildId }, JWT_SECRET, { expiresIn: '10m' });
  db.prepare('INSERT INTO verify_tokens (token, user_id, guild_id) VALUES (?,?,?)').run(token, interaction.user.id, interaction.guildId);
  await interaction.reply({ embeds: [embeds.info('קישור אימות', `[לחץ לאימות](${BASE_URL}/verify?token=${token})\nתקף ל-10 דקות`)], ephemeral: true });
}

async function completeVerification(client, userId, guildId) {
  try {
    const guild  = await client.guilds.fetch(guildId);
    const member = await guild.members.fetch(userId);
    if (config.roles.verified && config.roles.verified !== 'ROLE_ID') await member.roles.add(config.roles.verified);
    await sendLog(client, 'verify', embeds.success('אומת!', `👤 ${member.user.tag} (<@${userId}>) אומת בהצלחה!`));
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { sendVerifyPanel, handleVerifyButton, completeVerification };
