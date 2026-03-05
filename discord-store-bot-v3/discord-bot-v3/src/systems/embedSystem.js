const { EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db     = require('../utils/database');
const embeds = require('../utils/embeds');
const { v4: uuid } = require('uuid');
const config = require('../../config/config');

async function createEmbed(interaction, { title, description, color, footer, image, thumbnail, channel }) {
  const id = uuid().slice(0, 8);
  const embed = new EmbedBuilder().setTitle(title).setDescription(description).setColor(color ? parseInt(color.replace('#',''),16) : config.colors.primary);
  if (footer) embed.setFooter({ text: footer });
  if (image)  embed.setImage(image);
  if (thumbnail) embed.setThumbnail(thumbnail);
  embed.setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`product_stock:${id}`).setLabel('עדכן מלאי').setEmoji('📦').setStyle(ButtonStyle.Secondary)
  );
  const msg = await channel.send({ embeds: [embed], components: [row] });
  db.prepare('INSERT INTO embeds (id, guild_id, channel_id, message_id, data, created_by) VALUES (?,?,?,?,?,?)').run(id, interaction.guildId, channel.id, msg.id, JSON.stringify({ title, description, color, footer, image, thumbnail }), interaction.user.id);
  return { id, msg };
}

async function openEditModal(interaction, embedId) {
  const row = db.prepare('SELECT * FROM embeds WHERE id = ? AND guild_id = ?').get(embedId, interaction.guildId);
  if (!row) return interaction.reply({ embeds: [embeds.error('שגיאה', 'Embed לא נמצא.')], ephemeral: true });
  const data  = JSON.parse(row.data);
  const modal = new ModalBuilder().setCustomId(`embed_modal:edit:${embedId}`).setTitle('עריכת Embed');
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('title').setLabel('כותרת').setStyle(TextInputStyle.Short).setValue(data.title||'').setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('description').setLabel('תיאור').setStyle(TextInputStyle.Paragraph).setValue(data.description||'').setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('color').setLabel('צבע hex').setStyle(TextInputStyle.Short).setValue(data.color||'#5865F2').setRequired(false)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('footer').setLabel('Footer').setStyle(TextInputStyle.Short).setValue(data.footer||'').setRequired(false)),
  );
  await interaction.showModal(modal);
}

async function handleEmbedModal(interaction, [action, embedId], client) {
  if (action !== 'edit') return;
  await interaction.deferReply({ ephemeral: true });
  const dbRow = db.prepare('SELECT * FROM embeds WHERE id = ?').get(embedId);
  if (!dbRow) return interaction.editReply({ embeds: [embeds.error('שגיאה', 'לא נמצא.')] });
  const title = interaction.fields.getTextInputValue('title');
  const desc  = interaction.fields.getTextInputValue('description');
  const color = interaction.fields.getTextInputValue('color') || '#5865F2';
  const footer= interaction.fields.getTextInputValue('footer');
  try {
    const ch  = await client.channels.fetch(dbRow.channel_id);
    const msg = await ch.messages.fetch(dbRow.message_id);
    const em  = EmbedBuilder.from(msg.embeds[0]).setTitle(title).setDescription(desc).setColor(parseInt(color.replace('#',''),16));
    if (footer) em.setFooter({ text: footer });
    await msg.edit({ embeds: [em] });
    const old = JSON.parse(dbRow.data);
    db.prepare('UPDATE embeds SET data = ? WHERE id = ?').run(JSON.stringify({ ...old, title, description: desc, color, footer }), embedId);
    await interaction.editReply({ embeds: [embeds.success('עודכן!', 'ה-Embed עודכן.')] });
  } catch (e) { await interaction.editReply({ embeds: [embeds.error('שגיאה', e.message)] }); }
}

async function handleStockToggle(interaction, embedId, client) {
  const allowed = [config.roles.admin, config.roles.mod, config.roles.support];
  if (!allowed.some(r => interaction.member.roles.cache.has(r))) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });
  const dbRow = db.prepare('SELECT * FROM embeds WHERE id = ?').get(embedId);
  if (!dbRow) return interaction.reply({ embeds: [embeds.error('שגיאה', 'לא נמצא.')], ephemeral: true });
  try {
    const ch  = await client.channels.fetch(dbRow.channel_id);
    const msg = await ch.messages.fetch(dbRow.message_id);
    const em  = EmbedBuilder.from(msg.embeds[0]);
    let desc  = em.data.description || '';
    let inStock;
    if (desc.includes('✅ **במלאי**'))        { desc = desc.replace('✅ **במלאי**', '❌ **לא במלאי**'); inStock = false; }
    else if (desc.includes('❌ **לא במלאי**')) { desc = desc.replace('❌ **לא במלאי**', '✅ **במלאי**'); inStock = true; }
    else { desc += '\n\n✅ **במלאי**'; inStock = true; }
    em.setDescription(desc);
    await msg.edit({ embeds: [em] });
    await interaction.reply({ embeds: [embeds.success('עודכן!', `מלאי: ${inStock ? '✅ במלאי' : '❌ לא במלאי'}`)], ephemeral: true });
  } catch (e) { await interaction.reply({ embeds: [embeds.error('שגיאה', e.message)], ephemeral: true }); }
}

module.exports = { createEmbed, openEditModal, handleEmbedModal, handleStockToggle };
