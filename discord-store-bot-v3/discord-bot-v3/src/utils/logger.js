const config = require('../../config/config');

async function sendLog(client, type, embed) {
  const map = {
    mod:      config.channels.modLogs,
    join:     config.channels.joinLogs,
    leave:    config.channels.leaveLogs,
    message:  config.channels.messageLogs,
    voice:    config.channels.voiceLogs,
    role:     config.channels.roleLogs,
    server:   config.channels.serverLogs,
    ticket:   config.channels.ticketLogs,
    verify:   config.channels.verifyLogs,
    automod:  config.channels.automodLogs,
    order:    config.channels.orders,
    master:   config.channels.masterLog,
  };

  // לוג קטגוריה (עיצוב, בוטים וכו')
  if (type.startsWith('cat:')) {
    const key = type.replace('cat:', '');
    const chId = config.channels[key];
    if (!chId || chId === 'CHANNEL_ID') return;
    try {
      const ch = await client.channels.fetch(chId).catch(() => null);
      if (ch) await ch.send({ embeds: [embed] });
    } catch {}
    return;
  }

  const chId = map[type];
  if (!chId || chId === 'CHANNEL_ID') return;
  try {
    const ch = await client.channels.fetch(chId).catch(() => null);
    if (ch) await ch.send({ embeds: [embed] });
  } catch (e) {
    console.error(`[Logger:${type}]`, e.message);
  }
}

module.exports = { sendLog };
