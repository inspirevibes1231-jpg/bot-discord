# 🤖 Discord Store Bot V3

בוט דיסקורד מלא לחנות שירותים עם Slash Commands, מערכת לוגים מלאה, אוטומוד, ביקורות, קבלות וייצוא Excel.

---

## ✨ מערכות

| מערכת | תיאור |
|-------|-------|
| 🛒 מוצרים | קטלוג דינמי — הוסף/ערוך/מחק מוצרים דרך פקודות |
| 📩 טיקטים | פאנל → Select Menu → Modal פרטים → ערוץ פרטי → מודל סיכום עסקה → Transcript |
| 💼 עסקאות | כל עסקה נרשמת ב-DB, נשלחת ל-Master Log + לוג קטגוריה + קבלה ב-DM |
| ⭐ ביקורות | רק לקוחות שרכשו (תפקיד אוטומטי), נמחק אחרי כתיבת ביקורת |
| 📊 ייצוא | Excel מלא עם כל עסקה + גיליון סטטיסטיקות, אפשר לפי קטגוריה |
| 🎉 הגרלות | הגרלות מלאות עם כפתור השתתפות, reroll, סיום אוטומטי |
| 🖼️ Embed | יצירה + עריכה + כפתור מלאי (לצוות בלבד) |
| 🔨 מודרייישן | 13 פקודות מלאות + היסטוריית קייסים |
| 🛡️ אוטומוד | אנטי-ספאם + אנטי-ניוק + אנטי-לינק + אנטי-קללות |
| 📋 לוגים | 17 ערוצי לוגים, נבנים אוטומטית עם `/logs setup` |
| 🔐 אימות | אתר JWT, לחיצה → קישור פרטי → מאומת + תפקיד |
| 🚫 בלאקליסט | חסימת משתמשים + תפקיד blacklisted |

---

## ⚡ התקנה

```bash
npm install
cp .env.example .env
# ערוך .env עם TOKEN, CLIENT_ID, GUILD_ID, JWT_SECRET

# הגדר config/config.js עם IDs של תפקידים וערוצים

npm run deploy   # העלה slash commands לדיסקורד
npm start        # הפעל את הבוט
```

---

## 📋 כל הפקודות

### 🛒 מוצרים
- `/products list` — קטלוג מוצרים ציבורי
- `/products add [id] [name] [price]` — הוסף מוצר
- `/products edit [id]` — ערוך מחיר/שם/תיאור
- `/products stock [id] [true/false]` — עדכן מלאי
- `/products delete [id]` — מחק מוצר

### 📩 פניות / טיקטים
- `/ticket panel` — שלח פאנל בחירת קטגוריה
- `/ticket add [user]` — הוסף משתמש לפנייה
- `/ticket remove [user]` — הסר משתמש
- `/close` — סגור + מלא מודל עסקה (קבלה + לוגים אוטומטיים)
- `/pay [amount] [method]` — שלח בקשת תשלום

### ⭐ ביקורות
- `/vouch [1-5] [comment]` — כתוב ביקורת (רק לאחר רכישה)

### 🖼️ Embed
- `/embed create [title] [description] ...` — צור embed + כפתור מלאי
- `/embed edit [id]` — ערוך embed קיים

### 🎉 הגרלות
- `/giveaway start [prize] [duration] [winners]`
- `/giveaway end [id]`
- `/giveaway reroll [id]`

### 🔨 מודרייישן
- `/mod ban/unban/kick/timeout/untimeout/warn/warnings/clearwarnings/purge/slowmode/lock/unlock/cases`

### 🛡️ אוטומוד
- `/automod status` — מצב מערכות
- `/automod antispam/antilink/antiprofanity/antinuke [enabled]`

### 📊 אדמין
- `/admin stats` — סטטיסטיקות מלאות
- `/admin blacklist [user] [reason]`
- `/admin unblacklist [user]`
- `/admin blacklistlist`
- `/admin export all` — Excel כל העסקאות
- `/admin export category [name]` — Excel לפי קטגוריה

### 📋 לוגים
- `/logs setup` — צור 17 ערוצי לוגים אוטומטית
- `/logs info` — הצג מצב ערוצים

### 🔐 אימות
- `/verify panel` — שלח פאנל אימות

### ❓ עזרה
- `/help`

---

## 🚀 העלאה 24/7

### Railway (מומלץ)
1. `git init && git add . && git commit -m "init"`
2. railway.app → New → Deploy from GitHub
3. Variables: `TOKEN`, `CLIENT_ID`, `GUILD_ID`, `JWT_SECRET`, `BASE_URL=https://your-app.railway.app`

---

## 🔧 הגדרת מוצרים

ניתן להוסיף מוצרים בשתי דרכים:
1. דרך `config/config.js` — ברירת מחדל בטעינה ראשונה
2. דרך `/products add` — דינמי, נשמר ב-DB

לכל מוצר ניתן להגדיר `category_log` — מפתח ערוץ לוג (לדוגמה `logsDesign`) כדי שכל עסקה תיכנס גם לערוץ הקטגוריה שלה.
