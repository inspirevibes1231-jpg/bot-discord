const { checkExpiredGiveaways } = require('../systems/giveaway');
module.exports = { name: 'ready', once: true, execute(client) { console.log(`🚀 ${client.user.tag} online`); client.user.setActivity('🛒 /help | Store Bot', { type: 3 }); setInterval(() => checkExpiredGiveaways(client), 15_000); } };
