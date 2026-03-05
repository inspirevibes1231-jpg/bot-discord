const {
  ChannelType, PermissionsBitField,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder, EmbedBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const db      = require('../utils/database');
const embeds  = require('../utils/embeds');
const { sendLog } = require('../utils/logger');
const config  = require('../../config/config');
const { v4: uuid } = require('uuid');

// ── פאנל טיקטים ───────────────────────────────────────────────
async function sendTicketPanel(channel) {
  const products = db.prepare('SELECT * FROM products WHERE in_stock = 1').all();
  const list = products.length ? products : config.products;

  const embed = new EmbedBuilder()
    .setTitle(`🛒 ${config.store.name} — פתיחת פנייה`)
    .setDescription('בחר קטגוריה מהתפריט למטה.\nצוות השרת יגיב בהקדם האפשרי.')
    .setColor(config.colors.primary)
    .addFields(list.map(p => ({
      name: `${p.name} — ${config.store.currency}${p.price}`,
      value: `${p.description || ''}\n⏱️ ${p.delivery || p.deliveryTime || ''}`,
      inline: true,
    })))
    .setFooter({ text: config.store.name })
    .setTimestamp();

  const select = new StringSelectMenuBuilder()
    .setCustomId('ticket_product')
    .setPlaceholder('📂 בחר קטגוריה...')
    .addOptions(list.map(p => ({
      label: String(p.name).replace(/[^\w\s\u0590-\u05FF]/gu, '').trim().slice(0, 25) || String(p.id),
      description: `${config.store.currency}${p.price}`,
      value: String(p.id),
    })));

  await channel.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(select)] });
}

// ── בחירת קטגוריה ─────────────────────────────────────────────
async function handleTicketProductSelect(interaction, client) {
  const productId = interaction.values[0];
  const product   = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) || config.products.find(p => p.id === productId);
  if (!product) return interaction.reply({ embeds: [embeds.error('שגיאה', 'מוצר לא נמצא.')], ephemeral: true });

  // בדיקת בלאקליסט
  const bl = db.prepare('SELECT * FROM blacklist WHERE user_id = ?').get(interaction.user.id);
  if (bl) return interaction.reply({ embeds: [embeds.error('חסום', `אינך יכול לפתוח פניות. סיבה: ${bl.reason}`)], ephemeral: true });

  const modal = new ModalBuilder().setCustomId(`ticket_modal:${productId}`).setTitle(`פנייה — ${String(product.name).slice(0, 40)}`);
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('details').setLabel('פרטי הפנייה').setStyle(TextInputStyle.Paragraph).setPlaceholder('תאר בדיוק מה אתה צריך...').setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('deadline').setLabel('דדליין (אופציונלי)').setStyle(TextInputStyle.Short).setRequired(false)),
  );
  await interaction.showModal(modal);
}

// ── יצירת ערוץ טיקט ───────────────────────────────────────────
async function handleTicketModal(interaction, productId, client) {
  await interaction.deferReply({ ephemeral: true });
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) || config.products.find(p => p.id === productId);
  const guild   = interaction.guild;

  const existing = db.prepare('SELECT * FROM tickets WHERE user_id = ? AND status = ?').get(interaction.user.id, 'open');
  if (existing) return interaction.editReply({ embeds: [embeds.warning('טיקט קיים', `יש לך פנייה פתוחה: <#${existing.channel_id}>`)] });

  const details  = interaction.fields.getTextInputValue('details');
  const deadline = interaction.fields.getTextInputValue('deadline') || 'לא צוין';
  const ticketId = uuid().slice(0, 8);

  const channel = await guild.channels.create({
    name: `📩-${interaction.user.username}-${ticketId}`,
    type: ChannelType.GuildText,
    parent: config.channels.ticketCategory !== 'CATEGORY_ID' ? config.channels.ticketCategory : null,
    permissionOverwrites: [
      { id: guild.id,             deny:  [PermissionsBitField.Flags.ViewChannel] },
      { id: interaction.user.id,  allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.AttachFiles] },
      { id: config.roles.support, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
      { id: config.roles.admin,   allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
    ],
  });

  db.prepare('INSERT INTO tickets (id, channel_id, user_id, product_id) VALUES (?,?,?,?)').run(ticketId, channel.id, interaction.user.id, productId);

  const ticketEmbed = new EmbedBuilder()
    .setTitle(`📩 פנייה #${ticketId} — ${product.name}`)
    .setColor(config.colors.primary)
    .addFields(
      { name: '👤 לקוח',       value: `${interaction.user.tag} (<@${interaction.user.id}>)`, inline: true },
      { name: '🛒 קטגוריה',    value: String(product.name), inline: true },
      { name: '💰 מחיר',       value: `${config.store.currency}${product.price}`, inline: true },
      { name: '📅 דדליין',     value: deadline, inline: true },
      { name: '📝 פרטים',      value: details },
    )
    .setFooter({ text: `ID: ${ticketId}` })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket_close').setLabel('סגור פנייה').setEmoji('🔒').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`ticket_add_user:${ticketId}`).setLabel('הוסף משתמש').setEmoji('➕').setStyle(ButtonStyle.Secondary),
  );

  await channel.send({ content: `${interaction.user} | <@&${config.roles.support}>`, embeds: [ticketEmbed], components: [row] });
  await interaction.editReply({ embeds: [embeds.success('פנייה נפתחה!', `הפנייה שלך: ${channel}`)] });
  await sendLog(client, 'ticket', embeds.info(`📩 פנייה חדשה #${ticketId}`, `👤 ${interaction.user.tag}\n🛒 ${product.name}\n📌 <#${channel.id}>`));
}

// ── סגירת טיקט — פתיחת מודל סיכום עסקה ──────────────────────
async function handleTicketClose(interaction, client) {
  const isStaff = [config.roles.admin, config.roles.mod, config.roles.support].some(r => interaction.member.roles.cache.has(r));
  if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות יכול לסגור פניות.')], ephemeral: true });

  const ticket = db.prepare('SELECT * FROM tickets WHERE channel_id = ? AND status = ?').get(interaction.channel.id, 'open');
  if (!ticket) return interaction.reply({ embeds: [embeds.error('שגיאה', 'פנייה לא נמצאה.')], ephemeral: true });

  const modal = new ModalBuilder().setCustomId(`close_modal:${ticket.id}`).setTitle('סיכום עסקה');
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('customer_name').setLabel('שם הלקוח').setStyle(TextInputStyle.Short).setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('amount').setLabel('סכום ששולם').setStyle(TextInputStyle.Short).setPlaceholder('לדוגמה: 150').setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('payment_method').setLabel('אמצעי תשלום').setStyle(TextInputStyle.Short).setPlaceholder('PayPal / Bit / העברה').setRequired(true)),
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('details').setLabel('פירוט השירות שניתן').setStyle(TextInputStyle.Paragraph).setRequired(true)),
  );
  await interaction.showModal(modal);
}

// ── קבלת מודל סיכום — שמירה + לוגים + transcript ─────────────
async function handleCloseModal(interaction, ticketId, client) {
  await interaction.deferReply({ ephemeral: true });
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
  if (!ticket) return interaction.editReply({ embeds: [embeds.error('שגיאה', 'טיקט לא נמצא.')] });

  const customerName  = interaction.fields.getTextInputValue('customer_name');
  const amount        = parseInt(interaction.fields.getTextInputValue('amount')) || 0;
  const paymentMethod = interaction.fields.getTextInputValue('payment_method');
  const details       = interaction.fields.getTextInputValue('details');

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(ticket.product_id) || config.products.find(p => p.id === ticket.product_id);
  const transId = uuid().slice(0, 8);

  // שמירת עסקה
  db.prepare('INSERT INTO transactions (id, ticket_id, user_id, product_id, amount, details, customer_name, payment_method) VALUES (?,?,?,?,?,?,?,?)')
    .run(transId, ticketId, ticket.user_id, ticket.product_id, amount, details, customerName, paymentMethod);

  // עדכון טיקט
  db.prepare('UPDATE tickets SET status=?, closed_at=?, closed_by=? WHERE id=?')
    .run('closed', Math.floor(Date.now() / 1000), interaction.user.id, ticketId);

  // ── Transcript ─────────────────────────────────────────────
  let transcript = '';
  try {
    const msgs = await interaction.channel.messages.fetch({ limit: 100 });
    transcript = msgs.reverse().map(m => `[${new Date(m.createdTimestamp).toLocaleString('he-IL')}] ${m.author.tag}: ${m.content || '[embed/קובץ]'}`).join('\n');
    db.prepare('UPDATE tickets SET transcript=? WHERE id=?').run(transcript.slice(0, 10000), ticketId);
  } catch {}

  // ── Embed סיכום עסקה ──────────────────────────────────────
  const summaryEmbed = new EmbedBuilder()
    .setTitle(`💼 עסקה הושלמה — #${transId}`)
    .setColor(config.colors.success)
    .addFields(
      { name: '👤 לקוח',          value: `${customerName} (<@${ticket.user_id}>)`, inline: true },
      { name: '🛒 שירות',         value: product ? String(product.name) : ticket.product_id, inline: true },
      { name: '💰 סכום',          value: `${config.store.currency}${amount}`, inline: true },
      { name: '💳 אמצעי תשלום',   value: paymentMethod, inline: true },
      { name: '🆔 מזהה עסקה',     value: `\`${transId}\``, inline: true },
      { name: '👷 נסגר על ידי',   value: `${interaction.user.tag}`, inline: true },
      { name: '📝 פירוט',         value: details },
    ).setTimestamp();

  // שלח ל-Master Log
  await sendLog(client, 'master', summaryEmbed);

  // שלח ל-Category Log
  const catKey = product?.categoryLogKey || product?.category_log;
  if (catKey) await sendLog(client, `cat:${catKey}`, summaryEmbed);

  // שלח ללקוח — קבלה בDM
  try {
    const user = await client.users.fetch(ticket.user_id);
    const receiptEmbed = new EmbedBuilder()
      .setTitle(`🧾 קבלה — ${config.store.name}`)
      .setColor(config.colors.gold)
      .addFields(
        { name: '🆔 מספר קבלה', value: `\`${transId}\``, inline: true },
        { name: '🛒 שירות',     value: product ? String(product.name) : ticket.product_id, inline: true },
        { name: '💰 סכום',     value: `${config.store.currency}${amount}`, inline: true },
        { name: '💳 תשלום',    value: paymentMethod, inline: true },
        { name: '📅 תאריך',    value: new Date().toLocaleDateString('he-IL'), inline: true },
        { name: '📝 פירוט',    value: details },
      )
      .setFooter({ text: `${config.store.name} — תודה על הרכישה! 🙏` })
      .setTimestamp();
    await user.send({ embeds: [receiptEmbed] });

    // תפקיד ממתין לביקורת
    if (config.roles.pendingReview && config.roles.pendingReview !== 'ROLE_ID') {
      const guild  = interaction.guild;
      const member = await guild.members.fetch(ticket.user_id).catch(() => null);
      if (member) {
        await member.roles.add(config.roles.pendingReview).catch(() => {});
        db.prepare('INSERT OR REPLACE INTO pending_reviews (user_id, transaction_id, product_id, expires_at) VALUES (?,?,?,?)')
          .run(ticket.user_id, transId, ticket.product_id, Math.floor(Date.now() / 1000) + 7 * 24 * 3600);
        await user.send({ embeds: [embeds.info('🌟 ביקורת', `תודה על הרכישה!\nנשמח אם תכתוב ביקורת קצרה: \`/vouch\`\nיש לך 7 ימים לכתוב ביקורת.`)] });
      }
    }
  } catch {}

  await interaction.editReply({ embeds: [embeds.success('פנייה נסגרה!', `עסקה #${transId} נרשמה. הערוץ יימחק בעוד 10 שניות.`)] });
  await interaction.channel.send({ embeds: [embeds.error('פנייה נסגרה', `נסגרה על ידי ${interaction.user.tag} — נמחק בעוד 10 שניות.`)] });
  setTimeout(() => interaction.channel.delete().catch(() => {}), 10000);
}

// ── הוסף משתמש לטיקט ──────────────────────────────────────────
async function handleAddUser(interaction, ticketId, client) {
  // מוצג כ-modal לקבלת user ID
  const modal = new ModalBuilder().setCustomId(`add_user_modal:${ticketId}`).setTitle('הוסף משתמש לפנייה');
  modal.addComponents(
    new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('user_id').setLabel('User ID').setStyle(TextInputStyle.Short).setRequired(true))
  );
  await interaction.showModal(modal);
}

async function handleAddUserModal(interaction, ticketId, client) {
  const userId = interaction.fields.getTextInputValue('user_id');
  try {
    await interaction.channel.permissionOverwrites.create(userId, { ViewChannel: true, SendMessages: true });
    await interaction.reply({ embeds: [embeds.success('נוסף!', `<@${userId}> נוסף לפנייה.`)], ephemeral: true });
  } catch {
    await interaction.reply({ embeds: [embeds.error('שגיאה', 'ID לא חוקי.')], ephemeral: true });
  }
}

module.exports = { sendTicketPanel, handleTicketProductSelect, handleTicketModal, handleTicketClose, handleCloseModal, handleAddUser, handleAddUserModal };
