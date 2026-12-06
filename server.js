require('dotenv').config();
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');

const { TOKEN, GUILD_ID, INVITE_URL, SITE_ORIGIN = '*', PORT = 3000 } = process.env;
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

// حالة السيرفر (مفتوح/مقفل) تنحفظ في ملف
let open = true;
try { open = JSON.parse(fs.readFileSync('state.json')).open; } catch {}

// أوامر الأدمن داخل ديسكورد: !open  و  !close
client.on('messageCreate', (m) => {
  if (!m.guild || m.guild.id !== GUILD_ID || m.author.bot) return;
  if (!m.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;
  if (m.content !== '!open' && m.content !== '!close') return;
  open = m.content === '!open';
  fs.writeFileSync('state.json', JSON.stringify({ open }));
  m.reply(open ? '✅ السيرفر الحين مفتوح في الموقع' : '🔒 السيرفر الحين مقفل في الموقع');
});

// كاش دقيقة عشان ما نضغط على ديسكورد
let cache = null, cacheAt = 0;
async function getStatus() {
  if (cache && Date.now() - cacheAt < 60000) return { ...cache, open };
  const g = await client.guilds.fetch({ guild: GUILD_ID, withCounts: true });
  const channels = await g.channels.fetch();
  cache = {
    name: g.name,
    icon: g.iconURL({ size: 256, extension: 'png' }),
    members: g.approximateMemberCount,
    online: g.approximatePresenceCount,
    channels: channels.filter((c) => c && c.type !== 4).size, // بدون التصنيفات
    roles: g.roles.cache.size,
    boosts: g.premiumSubscriptionCount,
    boostLevel: g.premiumTier,
    created: g.createdAt.toISOString(),
    invite: INVITE_URL,
  };
  cacheAt = Date.now();
  return { ...cache, open };
}

const app = express();
app.use(cors({ origin: SITE_ORIGIN }));
app.get('/api/status', async (_req, res) => {
  try { res.json(await getStatus()); }
  catch (e) { console.error(e); res.status(503).json({ error: 'bot not ready' }); }
});
app.get('/', (_req, res) => res.send('Arab Legends bot is running'));

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
  client.user.setActivity('Arab Legends Community', { type: 3 }); // يتفرج على...
  app.listen(PORT, () => console.log(`API on port ${PORT}`));
});
client.login(TOKEN);
