const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db     = require('../utils/database');
const embeds = require('../utils/embeds');
const { v4: uuid } = require('uuid');
const { colors } = require('../../config/config');

async function createGiveaway(interaction, { prize, winners, duration, channel }) {
  const id     = uuid().slice(0, 8);
  const endsAt = Math.floor(Date.now() / 1000) + duration;

  const embed = new EmbedBuilder()
    .setTitle('🎉 הגרלה!')
    .setColor(colors.purple)
    .addFields(
      { name: '🎁 פרס', value: prize, inline: true },
      { name: '🏆 זוכים', value: `${winners}`, inline: true },
      { name: '⏰ מסתיים', value: `<t:${endsAt}:R>`, inline: true },
      { name: '👤 מארגן', value: interaction.user.tag, inline: true },
      { name: '👥 משתתפים', value: '0', inline: true },
    )
    .setFooter({ text: `ID: ${id}` })
    .setTimestamp(endsAt * 1000);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`giveaway_join:${id}`).setLabel('הצטרף! 🎉').setStyle(ButtonStyle.Primary)
  );

  const msg = await channel.send({ embeds: [embed], components: [row] });
  db.prepare('INSERT INTO giveaways (id, channel_id, message_id, prize, winners, host_id, ends_at) VALUES (?,?,?,?,?,?,?)')
    .run(id, channel.id, msg.id, prize, winners, interaction.user.id, endsAt);
  return { id, msg };
}

async function handleGiveawayJoin(interaction, giveawayId, client) {
  const row = db.prepare('SELECT * FROM giveaways WHERE id = ?').get(giveawayId);
  if (!row || row.ended) return interaction.reply({ embeds: [embeds.error('הסתיים', 'הגרלה זו הסתיימה.')], ephemeral: true });

  const participants = JSON.parse(row.participants);
  if (participants.includes(interaction.user.id)) return interaction.reply({ embeds: [embeds.warning('כבר נרשמת', 'אתה כבר משתתף!')], ephemeral: true });

  participants.push(interaction.user.id);
  db.prepare('UPDATE giveaways SET participants = ? WHERE id = ?').run(JSON.stringify(participants), giveawayId);

  try {
    const ch  = await client.channels.fetch(row.channel_id);
    const msg = await ch.messages.fetch(row.message_id);
    const em  = EmbedBuilder.from(msg.embeds[0]);
    const idx = em.data.fields?.findIndex(f => f.name === '👥 משתתפים');
    if (idx !== -1) em.data.fields[idx].value = `${participants.length}`;
    await msg.edit({ embeds: [em] });
  } catch {}

  await interaction.reply({ embeds: [embeds.success('נרשמת!', `הצטרפת להגרלה של **${row.prize}**! 🎉`)], ephemeral: true });
}

async function checkExpiredGiveaways(client) {
  const now  = Math.floor(Date.now() / 1000);
  const rows = db.prepare('SELECT * FROM giveaways WHERE ended = 0 AND ends_at <= ?').all(now);
  for (const row of rows) await endGiveaway(client, row);
}

async function endGiveaway(client, row) {
  db.prepare('UPDATE giveaways SET ended = 1 WHERE id = ?').run(row.id);
  const participants = JSON.parse(row.participants);
  let winnersText = '🚫 אין משתתפים';
  if (participants.length) {
    const picked = participants.sort(() => Math.random() - 0.5).slice(0, Math.min(row.winners, participants.length));
    winnersText  = picked.map(id => `<@${id}>`).join(', ');
    try {
      const ch = await client.channels.fetch(row.channel_id);
      await ch.send({ embeds: [new EmbedBuilder().setTitle('🎉 הגרלה הסתיימה!').setColor(0x57F287).setDescription(`**פרס:** ${row.prize}\n**זוכים:** ${winnersText}\n🎊 מזל טוב!`).setTimestamp()] });
    } catch {}
  }
  try {
    const ch  = await client.channels.fetch(row.channel_id);
    const msg = await ch.messages.fetch(row.message_id);
    await msg.edit({ embeds: [new EmbedBuilder().setTitle('🎉 הגרלה הסתיימה!').setColor(0xED4245).addFields({ name: '🎁 פרס', value: row.prize, inline: true }, { name: '🏆 זוכים', value: winnersText, inline: true }, { name: '👥 משתתפים', value: `${participants.length}`, inline: true }).setTimestamp()], components: [] });
  } catch {}
}

module.exports = { createGiveaway, handleGiveawayJoin, checkExpiredGiveaways, endGiveaway };
