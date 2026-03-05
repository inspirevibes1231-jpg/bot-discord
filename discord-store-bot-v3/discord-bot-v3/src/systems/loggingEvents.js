const { EmbedBuilder } = require('discord.js');
const { sendLog } = require('../utils/logger');
const { checkNuke } = require('./automod');
const { colors } = require('../../config/config');

async function guildMemberAdd(member, client) {
  const embed = new EmbedBuilder().setTitle('📥 משתמש הצטרף').setColor(colors.success).setThumbnail(member.user.displayAvatarURL())
    .addFields({ name: 'משתמש', value: `${member.user.tag} (<@${member.id}>)`, inline: true }, { name: 'ID', value: member.id, inline: true }, { name: 'חשבון נוצר', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }, { name: 'סה"כ', value: `${member.guild.memberCount}`, inline: true }).setTimestamp();
  await sendLog(client, 'join', embed);
}

async function guildMemberRemove(member, client) {
  const embed = new EmbedBuilder().setTitle('📤 משתמש עזב').setColor(colors.error).setThumbnail(member.user.displayAvatarURL())
    .addFields({ name: 'משתמש', value: `${member.user.tag} (<@${member.id}>)`, inline: true }, { name: 'ID', value: member.id, inline: true }).setTimestamp();
  await sendLog(client, 'leave', embed);
}

async function messageDelete(message, client) {
  if (!message.guild || message.author?.bot) return;
  const embed = new EmbedBuilder().setTitle('🗑️ הודעה נמחקה').setColor(colors.warning)
    .addFields({ name: 'מאת', value: `${message.author?.tag} (<@${message.author?.id}>)`, inline: true }, { name: 'ערוץ', value: `<#${message.channelId}>`, inline: true }, { name: 'תוכן', value: message.content?.slice(0, 1024) || '*[ללא טקסט]*' }).setTimestamp();
  await sendLog(client, 'message', embed);
}

async function messageUpdate(oldMsg, newMsg, client) {
  if (!oldMsg.guild || oldMsg.author?.bot || oldMsg.content === newMsg.content) return;
  const embed = new EmbedBuilder().setTitle('✏️ הודעה נערכה').setColor(colors.info)
    .addFields({ name: 'מאת', value: `${oldMsg.author?.tag} (<@${oldMsg.author?.id}>)`, inline: true }, { name: 'ערוץ', value: `<#${oldMsg.channelId}>`, inline: true }, { name: 'לפני', value: oldMsg.content?.slice(0, 512) || '*ריק*' }, { name: 'אחרי', value: newMsg.content?.slice(0, 512) || '*ריק*' }).setURL(newMsg.url).setTimestamp();
  await sendLog(client, 'message', embed);
}

async function voiceStateUpdate(oldState, newState, client) {
  const member = newState.member || oldState.member;
  if (!member) return;
  let title, color, fieldVal;
  if (!oldState.channelId && newState.channelId) { title = '🔊 נכנס לקולי'; color = colors.success; fieldVal = `<#${newState.channelId}>`; }
  else if (oldState.channelId && !newState.channelId) { title = '🔇 עזב קולי'; color = colors.error; fieldVal = `<#${oldState.channelId}>`; }
  else if (oldState.channelId !== newState.channelId) { title = '🔀 עבר קולי'; color = colors.warning; fieldVal = `<#${oldState.channelId}> → <#${newState.channelId}>`; }
  else return;
  const embed = new EmbedBuilder().setTitle(title).setColor(color).addFields({ name: 'משתמש', value: `${member.user.tag}`, inline: true }, { name: 'ערוץ', value: fieldVal, inline: true }).setTimestamp();
  await sendLog(client, 'voice', embed);
}

async function guildMemberUpdate(oldMember, newMember, client) {
  const added = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
  const removed = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));
  if (!added.size && !removed.size) return;
  const embed = new EmbedBuilder().setTitle('🏷️ שינוי תפקידים').setColor(colors.purple)
    .addFields(
      { name: 'משתמש', value: `${newMember.user.tag}`, inline: true },
      ...(added.size   ? [{ name: '➕ נוספו',  value: added.map(r => `<@&${r.id}>`).join(', ') }] : []),
      ...(removed.size ? [{ name: '➖ הוסרו', value: removed.map(r => `<@&${r.id}>`).join(', ') }] : []),
    ).setTimestamp();
  await sendLog(client, 'role', embed);
}

// אנטי-ניוק events
async function channelDelete(channel, client) {
  try {
    const logs = await channel.guild.fetchAuditLogs({ type: 12, limit: 1 });
    const entry = logs.entries.first();
    if (entry) await checkNuke(channel.guild, entry.executor?.id, 'channelDelete', client);
  } catch {}
}

async function guildBanAdd(ban, client) {
  try {
    const logs = await ban.guild.fetchAuditLogs({ type: 22, limit: 1 });
    const entry = logs.entries.first();
    if (entry) await checkNuke(ban.guild, entry.executor?.id, 'ban', client);
  } catch {}
}

module.exports = { guildMemberAdd, guildMemberRemove, messageDelete, messageUpdate, voiceStateUpdate, guildMemberUpdate, channelDelete, guildBanAdd };
