module.exports = {
  // ── צבעים ─────────────────────────────────────────
  colors: {
    primary:  0x5865F2,
    success:  0x57F287,
    error:    0xED4245,
    warning:  0xFEE75C,
    info:     0x5865F2,
    purple:   0x9B59B6,
    gold:     0xF1C40F,
  },

  // ── חנות ──────────────────────────────────────────
  store: {
    name: 'שם החנות',
    currency: '₪',
    paymentMethods: ['PayPal', 'Bit', 'העברה בנקאית'],
    paypalEmail: 'your@paypal.com',
  },

  // ── מוצרים / קטגוריות ─────────────────────────────
  // ניתן לנהל דרך /product add | ערכים כאן הם ברירת מחדל
  products: [
    { id: 'design',  name: '🎨 עיצוב',       categoryLogKey: 'logsDesign',  price: 150, deliveryTime: '24-48 שעות', inStock: true },
    { id: 'bot',     name: '🤖 בוטים',        categoryLogKey: 'logsBots',    price: 300, deliveryTime: '2-5 ימים',    inStock: true },
    { id: 'website', name: '🌐 אתרים',        categoryLogKey: 'logsWebsite', price: 800, deliveryTime: '5-10 ימים',   inStock: true },
    { id: 'banner',  name: '📱 באנרים',       categoryLogKey: 'logsBanners', price: 80,  deliveryTime: '12-24 שעות', inStock: true },
  ],

  // ── ערוצים ─────────────────────────────────────────
  channels: {
    // טיקטים
    ticketCategory:  'CATEGORY_ID',
    ticketLogs:      'CHANNEL_ID',

    // לוגים כלליים
    modLogs:         'CHANNEL_ID',
    joinLogs:        'CHANNEL_ID',
    leaveLogs:       'CHANNEL_ID',
    messageLogs:     'CHANNEL_ID',
    voiceLogs:       'CHANNEL_ID',
    roleLogs:        'CHANNEL_ID',
    serverLogs:      'CHANNEL_ID',
    verifyLogs:      'CHANNEL_ID',
    automodLogs:     'CHANNEL_ID',

    // חנות
    masterLog:       'CHANNEL_ID',   // לוג מרכזי — כל עסקה
    logsDesign:      'CHANNEL_ID',   // לוג עיצוב
    logsBots:        'CHANNEL_ID',   // לוג בוטים
    logsWebsite:     'CHANNEL_ID',   // לוג אתרים
    logsBanners:     'CHANNEL_ID',   // לוג באנרים
    orders:          'CHANNEL_ID',
    reviews:         'CHANNEL_ID',
    products:        'CHANNEL_ID',
    verify:          'CHANNEL_ID',
    giveaways:       'CHANNEL_ID',
  },

  // ── תפקידים ────────────────────────────────────────
  roles: {
    admin:          'ROLE_ID',
    mod:            'ROLE_ID',
    support:        'ROLE_ID',
    customer:       'ROLE_ID',
    verified:       'ROLE_ID',
    pendingReview:  'ROLE_ID',   // ניתן אחרי רכישה, מוסר אחרי ביקורת
    muted:          'ROLE_ID',
    blacklisted:    'ROLE_ID',
  },

  // ── אוטומוד ────────────────────────────────────────
  automod: {
    enabled: true,

    // אנטי-ספאם
    antispam: {
      enabled: true,
      maxMessages: 5,      // מספר מקסימלי
      timeWindow: 4000,    // מילישניות
      action: 'timeout',   // warn | timeout | kick | ban
      timeoutDuration: 60000,
    },

    // אנטי-ניוק
    antinuke: {
      enabled: true,
      maxChannelDeletes: 3,
      maxBans: 3,
      maxRoleDeletes: 3,
      timeWindow: 10000,   // 10 שניות
      action: 'ban',
    },

    // אנטי-לינק
    antilink: {
      enabled: true,
      allowedDomains: ['discord.com', 'discord.gg'],
      action: 'delete',    // delete | warn | timeout
      ignoredRoles: [],    // IDs של רולים שמותר להם
    },

    // אנטי-קללות
    antiprofanity: {
      enabled: true,
      words: [
        // הוסף מילים כאן
        'example_bad_word_1',
        'example_bad_word_2',
      ],
      action: 'delete',    // delete | warn | timeout
    },
  },
};
