const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db      = require('../../utils/database');
const embeds  = require('../../utils/embeds');
const config  = require('../../../config/config');

// אתחול מוצרי ברירת מחדל אם הטבלה ריקה
function ensureProducts() {
  const count = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (count === 0) {
    for (const p of config.products) {
      db.prepare('INSERT OR IGNORE INTO products (id, name, description, price, delivery, category_log, in_stock) VALUES (?,?,?,?,?,?,?)')
        .run(p.id, p.name, p.description || '', p.price, p.deliveryTime || '', p.categoryLogKey || '', p.inStock ? 1 : 0);
    }
  }
}

module.exports = {
  data: new SlashCommandBuilder().setName('products').setDescription('קטלוג מוצרים ועריכתם')
    .addSubcommand(s => s.setName('list').setDescription('הצג קטלוג מוצרים'))
    .addSubcommand(s => s.setName('add').setDescription('הוסף מוצר (אדמין)')
      .addStringOption(o => o.setName('id').setDescription('מזהה ייחודי').setRequired(true))
      .addStringOption(o => o.setName('name').setDescription('שם').setRequired(true))
      .addIntegerOption(o => o.setName('price').setDescription('מחיר').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('תיאור'))
      .addStringOption(o => o.setName('delivery').setDescription('זמן אספקה'))
      .addStringOption(o => o.setName('category_log').setDescription('מפתח ערוץ לוג (לדוגמה: logsDesign)'))
    )
    .addSubcommand(s => s.setName('edit').setDescription('ערוך מוצר (אדמין)')
      .addStringOption(o => o.setName('id').setDescription('מזהה מוצר').setRequired(true))
      .addIntegerOption(o => o.setName('price').setDescription('מחיר חדש'))
      .addStringOption(o => o.setName('name').setDescription('שם חדש'))
      .addStringOption(o => o.setName('description').setDescription('תיאור חדש'))
    )
    .addSubcommand(s => s.setName('stock').setDescription('עדכן מלאי (צוות)')
      .addStringOption(o => o.setName('id').setDescription('מזהה מוצר').setRequired(true))
      .addBooleanOption(o => o.setName('in_stock').setDescription('במלאי?').setRequired(true))
    )
    .addSubcommand(s => s.setName('delete').setDescription('מחק מוצר (אדמין)')
      .addStringOption(o => o.setName('id').setDescription('מזהה מוצר').setRequired(true))
    ),

  async execute(interaction, client) {
    ensureProducts();
    const sub     = interaction.options.getSubcommand();
    const isAdmin = interaction.member.roles.cache.has(config.roles.admin);
    const isStaff = isAdmin || [config.roles.mod, config.roles.support].some(r => interaction.member.roles.cache.has(r));

    if (sub === 'list') {
      const list = db.prepare('SELECT * FROM products ORDER BY created_at').all();
      if (!list.length) return interaction.reply({ embeds: [embeds.warning('ריק', 'אין מוצרים. הוסף עם /products add')], ephemeral: true });

      const embed = new EmbedBuilder()
        .setTitle(`🛒 ${config.store.name} — קטלוג שירותים`)
        .setColor(config.colors.primary)
        .setTimestamp()
        .setFooter({ text: `${list.filter(p => p.in_stock).length} שירותים זמינים` });

      for (const p of list) {
        embed.addFields({
          name: `${p.in_stock ? '✅' : '❌'} ${p.name}`,
          value: [
            p.description || '',
            `💰 **${config.store.currency}${p.price}**`,
            p.delivery ? `⏱️ ${p.delivery}` : '',
          ].filter(Boolean).join(' | '),
          inline: true,
        });
      }
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'add') {
      if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });
      const id = interaction.options.getString('id');
      const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
      if (existing) return interaction.reply({ embeds: [embeds.error('קיים', `מוצר עם ID "${id}" כבר קיים.`)], ephemeral: true });

      db.prepare('INSERT INTO products (id, name, description, price, delivery, category_log, in_stock) VALUES (?,?,?,?,?,?,1)').run(
        id,
        interaction.options.getString('name'),
        interaction.options.getString('description') || '',
        interaction.options.getInteger('price'),
        interaction.options.getString('delivery') || '',
        interaction.options.getString('category_log') || '',
      );
      return interaction.reply({ embeds: [embeds.success('נוסף!', `המוצר \`${id}\` נוסף לקטלוג.`)], ephemeral: true });
    }

    if (sub === 'edit') {
      if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });
      const id = interaction.options.getString('id');
      const price = interaction.options.getInteger('price');
      const name  = interaction.options.getString('name');
      const desc  = interaction.options.getString('description');
      if (price) db.prepare('UPDATE products SET price = ? WHERE id = ?').run(price, id);
      if (name)  db.prepare('UPDATE products SET name = ? WHERE id = ?').run(name, id);
      if (desc)  db.prepare('UPDATE products SET description = ? WHERE id = ?').run(desc, id);
      return interaction.reply({ embeds: [embeds.success('עודכן!', `המוצר \`${id}\` עודכן.`)], ephemeral: true });
    }

    if (sub === 'stock') {
      if (!isStaff) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק צוות.')], ephemeral: true });
      const id      = interaction.options.getString('id');
      const inStock = interaction.options.getBoolean('in_stock');
      db.prepare('UPDATE products SET in_stock = ? WHERE id = ?').run(inStock ? 1 : 0, id);
      return interaction.reply({ embeds: [embeds.success('עודכן!', `מלאי \`${id}\`: ${inStock ? '✅ במלאי' : '❌ לא במלאי'}`)], ephemeral: true });
    }

    if (sub === 'delete') {
      if (!isAdmin) return interaction.reply({ embeds: [embeds.error('אין הרשאה', 'רק אדמינים.')], ephemeral: true });
      const id = interaction.options.getString('id');
      db.prepare('DELETE FROM products WHERE id = ?').run(id);
      return interaction.reply({ embeds: [embeds.success('נמחק!', `המוצר \`${id}\` נמחק.`)], ephemeral: true });
    }
  },
};
