// index.js
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');

const TOKEN = 'MTQyMDE5OTA1NTU3Mjg2MTA0MQ.Gsb2_8.nyfFEMuaFHfiZ4Xrhqzwdh69UF9fiMSTh4Z79c'; // put your bot token here (never share it)
const PREFIX = '!';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // needed for prefix commands
  ]
});

// simple cooldown maps to prevent spam
const cooldowns = {
  gif: new Map(),       // userId -> lastTimestamp
  announce: new Map()   // guildId -> lastTimestamp
};

const GIF_URL = 'https://tenor.com/bK7WF.gif';

function isOnCooldown(map, key, seconds) {
  const now = Date.now();
  const last = map.get(key) || 0;
  if (now - last < seconds * 1000) return true;
  map.set(key, now);
  return false;
}

client.on('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.guild) return; // ignore DMs
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  // !gif -> sends the GIF once, 5s per-user cooldown
  if (cmd === 'gif') {
    if (isOnCooldown(cooldowns.gif, message.author.id, 5)) {
      return message.reply('Please wait a few seconds before sending another GIF.');
    }
    // send the gif (visible as a single message)
    return message.channel.send(GIF_URL);
  }

  // !announce <text> -> admin-only announcement, pings @everyone once
  if (cmd === 'announce') {
    // permission check: allow administrator or MANAGE_GUILD (adjust as you like)
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator) &&
        !message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
      return message.reply("You don't have permission to run that command.");
    }

    const text = args.join(' ').trim();
    if (!text) {
      return message.reply('Usage: !announce Your announcement here');
    }

    // rate limit: one announce per guild every 60 seconds
    const guildKey = message.guild.id;
    if (isOnCooldown(cooldowns.announce, guildKey, 60)) {
      return message.reply('Announcements are rate-limited. Try again in a bit.');
    }

    // send announcement with a single @everyone mention (allowedMentions set intentionally)
    await message.channel.send({
      content: `@everyone\n${text}`,
      allowedMentions: { parse: ['everyone'] } // allow the single everyone ping
    });

    return message.react('✅');
  }
});

client.login(TOKEN);
