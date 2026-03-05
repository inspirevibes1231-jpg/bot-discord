const l = require('../systems/loggingEvents'); module.exports = { name: 'guildMemberRemove', execute: (m,c) => l.guildMemberRemove(m,c) };
