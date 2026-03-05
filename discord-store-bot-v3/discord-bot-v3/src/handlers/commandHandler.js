const fs = require('fs'), path = require('path');
module.exports = (client) => {
  const base = path.join(__dirname, '../commands');
  for (const folder of fs.readdirSync(base)) {
    for (const file of fs.readdirSync(`${base}/${folder}`).filter(f => f.endsWith('.js'))) {
      const cmd = require(`${base}/${folder}/${file}`);
      if (cmd.data && cmd.execute) { client.commands.set(cmd.data.name, cmd); console.log(`✅ [CMD] ${cmd.data.name}`); }
    }
  }
};
