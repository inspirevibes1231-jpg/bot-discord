const l = require('../systems/loggingEvents'); module.exports = { name: 'guildMemberUpdate', execute: (o,n,c) => l.guildMemberUpdate(o,n,c) };
