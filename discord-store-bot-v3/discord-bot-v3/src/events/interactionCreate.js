const embeds = require('../utils/embeds');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {

    // ── Slash Commands ─────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const cmd = client.commands.get(interaction.commandName);
      if (!cmd) return;
      try { await cmd.execute(interaction, client); }
      catch (err) {
        console.error(`[CMD] ${interaction.commandName}:`, err);
        const r = { embeds: [embeds.error('שגיאה', err.message || 'שגיאה לא ידועה')], ephemeral: true };
        interaction.replied || interaction.deferred ? interaction.followUp(r) : interaction.reply(r);
      }
      return;
    }

    // ── Buttons ────────────────────────────────────────────────
    if (interaction.isButton()) {
      const [action, ...params] = interaction.customId.split(':');
      const tickets  = require('../systems/tickets');
      const giveaway = require('../systems/giveaway');
      const verify   = require('../systems/verify');
      const embedSys = require('../systems/embedSystem');

      if (action === 'ticket_close')       return tickets.handleTicketClose(interaction, client);
      if (action === 'ticket_add_user')    return tickets.handleAddUser(interaction, params[0], client);
      if (action === 'giveaway_join')      return giveaway.handleGiveawayJoin(interaction, params[0], client);
      if (action === 'verify_start')       return verify.handleVerifyButton(interaction, client);
      if (action === 'product_stock')      return embedSys.handleStockToggle(interaction, params[0], client);
    }

    // ── Modals ─────────────────────────────────────────────────
    if (interaction.isModalSubmit()) {
      const [action, ...params] = interaction.customId.split(':');
      const tickets  = require('../systems/tickets');
      const embedSys = require('../systems/embedSystem');

      if (action === 'ticket_modal')    return tickets.handleTicketModal(interaction, params[0], client);
      if (action === 'close_modal')     return tickets.handleCloseModal(interaction, params[0], client);
      if (action === 'add_user_modal')  return tickets.handleAddUserModal(interaction, params[0], client);
      if (action === 'embed_modal')     return embedSys.handleEmbedModal(interaction, params, client);
    }

    // ── Select Menus ───────────────────────────────────────────
    if (interaction.isStringSelectMenu()) {
      const [action] = interaction.customId.split(':');
      if (action === 'ticket_product') {
        const tickets = require('../systems/tickets');
        return tickets.handleTicketProductSelect(interaction, client);
      }
    }
  },
};
