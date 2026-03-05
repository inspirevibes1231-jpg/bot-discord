const l = require('../systems/loggingEvents'); module.exports = { name: 'guildMemberAdd', execute: (m,c) => l.guildMemberAdd(m,c) };
