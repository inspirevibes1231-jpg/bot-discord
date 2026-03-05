const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const config = require('../../config/config');
const { sendLog } = require('../utils/logger');

// ── מעקב הודעות לאנטי-ספאם ────────────────────────────────────
const spamTracker = new Map(); // userId → [timestamps]

// ── מעקב פעולות לאנטי-ניוק ────────────────────────────────────
const nukeTracker = new Map(); // userId → { channelDeletes, bans, roleDeletes, lastReset }

function getNukeEntry(userId) {
  if (!nukeTracker.has(userId)) {
    nukeTracker.set(userId, { channelDeletes: 0, bans: 0, roleDeletes: 0, lastReset: Date.now() });
  }
  const entry = nukeTracker.get(userId);
  if (Date.now() - entry.lastReset > config.automod.antinuke.timeWindow) {
    entry.channelDeletes = 0; entry.bans = 0; entry.roleDeletes = 0;
    entry.lastReset = Date.now();
  }
  return entry;
}

// ── כלי עזר ───────────────────────────────────────────────────
function isStaff(member) {
  const { admin, mod } = config.roles;
  return member.roles.cache.has(admin) || member.roles.cache.has(mod) || member.permissions.has(PermissionsBitField.Flags.Administrator);
}

async function punish(member, action, reason, duration, client) {
  try {
    switch (action) {
      case 'warn':
        await member.send({ embeds: [new EmbedBuilder().setTitle('⚠️ אזהרה אוטומטית').setDescription(reason).setColor(0xFEE75C)] }).catch(() => {});
        break;
      case 'timeout':
        await member.timeout(duration || 60000, reason);
        break;
      case 'kick':
        await member.kick(reason);
        break;
      case 'ban':
        await member.ban({ reason });
        break;
    }
    const embed = new EmbedBuilder()
      .setTitle(`🤖 אוטומוד — ${action.toUpperCase()}`)
      .setColor(0xED4245)
      .addFields(
        { name: 'משתמש', value: `${member.user.tag} (<@${member.id}>)`, inline: true },
        { name: 'סיבה', value: reason, inline: true },
      ).setTimestamp();
    await sendLog(client, 'automod', embed);
  } catch (e) {
    console.error('[Automod punish]', e.message);
  }
}

// ════════════════════════════════════════════════════════════════
// אנטי-ספאם
// ════════════════════════════════════════════════════════════════
async function checkSpam(message, client) {
  if (!config.automod.antispam.enabled) return false;
  if (!message.guild || message.author.bot) return false;
  const member = message.member;
  if (!member || isStaff(member)) return false;

  const { maxMessages, timeWindow, action, timeoutDuration } = config.automod.antispam;
  const now = Date.now();
  const timestamps = spamTracker.get(message.author.id) || [];

  const recent = timestamps.filter(t => now - t < timeWindow);
  recent.push(now);
  spamTracker.set(message.author.id, recent);

  if (recent.length >= maxMessages) {
    spamTracker.delete(message.author.id);
    // מחק הודעות
    try {
      const msgs = await message.channel.messages.fetch({ limit: 10 });
      const toDelete = msgs.filter(m => m.author.id === message.author.id);
      await message.channel.bulkDelete(toDelete, true).catch(() => {});
    } catch {}
    await punish(member, action, 'ספאם — שליחת הודעות רבות מדי', timeoutDuration, client);
    return true;
  }
  return false;
}

// ════════════════════════════════════════════════════════════════
// אנטי-ניוק
// ════════════════════════════════════════════════════════════════
async function checkNuke(guild, executorId, type, client) {
  if (!config.automod.antinuke.enabled) return;
  if (!executorId) return;

  const member = await guild.members.fetch(executorId).catch(() => null);
  if (!member || isStaff(member)) return;

  const { maxChannelDeletes, maxBans, maxRoleDeletes, action } = config.automod.antinuke;
  const entry = getNukeEntry(executorId);

  if (type === 'channelDelete') entry.channelDeletes++;
  if (type === 'ban') entry.bans++;
  if (type === 'roleDelete') entry.roleDeletes++;

  const triggered =
    entry.channelDeletes >= maxChannelDeletes ||
    entry.bans >= maxBans ||
    entry.roleDeletes >= maxRoleDeletes;

  if (triggered) {
    nukeTracker.delete(executorId);
    await punish(member, action, `ניסיון ניוק — ${type} חריג`, null, client);
  }
}

// ════════════════════════════════════════════════════════════════
// אנטי-לינק
// ════════════════════════════════════════════════════════════════
async function checkLink(message, client) {
  if (!config.automod.antilink.enabled) return false;
  if (!message.guild || message.author.bot) return false;
  const member = message.member;
  if (!member || isStaff(member)) return false;

  const { allowedDomains, action, ignoredRoles } = config.automod.antilink;
  if (ignoredRoles.some(r => member.roles.cache.has(r))) return false;

  const urlRegex = /(https?:\/\/|discord\.gg\/|www\.)[^\s]+/gi;
  const urls = message.content.match(urlRegex);
  if (!urls) return false;

  const hasBlockedLink = urls.some(url => {
    return !allowedDomains.some(domain => url.includes(domain));
  });

  if (hasBlockedLink) {
    await message.delete().catch(() => {});
    if (action !== 'delete') {
      await punish(member, action, 'שליחת קישור לא מורשה', 300000, client);
    } else {
      await message.channel.send({ content: `${member} ❌ לינקים אינם מורשים בשרת זה!` }).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
      const embed = new EmbedBuilder().setTitle('🔗 אוטומוד — לינק נמחק').setColor(0xFEE75C)
        .addFields({ name: 'משתמש', value: `${member.user.tag}`, inline: true }, { name: 'ערוץ', value: `<#${message.channelId}>`, inline: true }).setTimestamp();
      await sendLog(client, 'automod', embed);
    }
    return true;
  }
  return false;
}

// ════════════════════════════════════════════════════════════════
// אנטי-קללות
// ════════════════════════════════════════════════════════════════
async function checkProfanity(message, client) {
  if (!config.automod.antiprofanity.enabled) return false;
  if (!message.guild || message.author.bot) return false;
  const member = message.member;
  if (!member || isStaff(member)) return false;

  const { words, action } = config.automod.antiprofanity;
  const content = message.content.toLowerCase();
  const found = words.find(w => content.includes(w.toLowerCase()));
  if (!found) return false;

  await message.delete().catch(() => {});
  if (action !== 'delete') {
    await punish(member, action, `שימוש בשפה פוגעת`, 300000, client);
  } else {
    await message.channel.send({ content: `${member} ❌ שפה פוגעת אינה מותרת כאן!` }).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
    const embed = new EmbedBuilder().setTitle('🤬 אוטומוד — קללה נמחקה').setColor(0xFEE75C)
      .addFields({ name: 'משתמש', value: `${member.user.tag}` }, { name: 'ערוץ', value: `<#${message.channelId}>` }).setTimestamp();
    await sendLog(client, 'automod', embed);
  }
  return true;
}

module.exports = { checkSpam, checkNuke, checkLink, checkProfanity };
