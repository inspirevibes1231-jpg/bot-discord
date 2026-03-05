const fs = require('fs'), path = require('path');
module.exports = (client) => {
  const base = path.join(__dirname, '../events');
  for (const file of fs.readdirSync(base).filter(f => f.endsWith('.js'))) {
    const evt = require(`${base}/${file}`);
    const fn = (...args) => evt.execute(...args, client);
    evt.once ? client.once(evt.name, fn) : client.on(evt.name, fn);
    console.log(`✅ [EVT] ${evt.name}`);
  }
};
