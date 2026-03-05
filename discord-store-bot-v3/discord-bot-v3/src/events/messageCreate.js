const log = require('../systems/loggingEvents');
const { checkSpam, checkLink, checkProfanity } = require('../systems/automod');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author?.bot || !message.guild) return;
    if (await checkSpam(message, client)) return;
    if (await checkLink(message, client)) return;
    if (await checkProfanity(message, client)) return;
  }
};
