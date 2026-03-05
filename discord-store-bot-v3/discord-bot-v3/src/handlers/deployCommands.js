require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { REST, Routes } = require('discord.js');
const fs = require('fs'), path = require('path');
const commands = [];
const base = path.join(__dirname, '../commands');
for (const folder of fs.readdirSync(base))
  for (const file of fs.readdirSync(`${base}/${folder}`).filter(f => f.endsWith('.js'))) {
    const cmd = require(`${base}/${folder}/${file}`);
    if (cmd.data) commands.push(cmd.data.toJSON());
  }
const rest = new REST().setToken(process.env.TOKEN);
(async () => {
  console.log(`📤 מעלה ${commands.length} פקודות...`);
  await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
  console.log('✅ הצלחה!');
})().catch(console.error);
