const {
  Client, GatewayIntentBits, Partials,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle,
  ChannelType, Events
} = require('discord.js');
const cron = require('node-cron');
require('dotenv').config();

const {
  DISCORD_TOKEN, CHANNEL_ID, USER_ID,
  REMINDER_CRON = '0 9 * * 1-5', TIMEZONE = 'Africa/Kigali'
} = process.env;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

function isoDate() {
  const d = new Date();
  // format as YYYY-MM-DD in local server time; display only
  return d.toISOString().slice(0, 10);
}

// 1) Build the “Share today’s items” DM
async function sendDailyPrompt() {
  try {
    const user = await client.users.fetch(USER_ID);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('open_checkin')
        .setLabel("Share today's items")
        .setStyle(ButtonStyle.Primary)
    );

    await user.send({
      content: `Good morning! What are you trying to achieve today?\nI’ll share them in the team channel.`,
      components: [row],
    });
  } catch (err) {
    // If DMs are closed, post a gentle nudge in the team channel
    const channel = await client.channels.fetch(CHANNEL_ID).catch(() => null);
    if (channel) {
      await channel.send(`<@${USER_ID}> I couldn’t DM you. Click the button to share your items.`);
      // Recreate the button in-channel
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('open_checkin')
          .setLabel("Share today's items")
          .setStyle(ButtonStyle.Primary)
      );
      await channel.send({ components: [row] });
    }
    console.error('DM failed:', err.message);
  }
}

// 2) Modal builder for 5 inputs (3–5 required, but we’ll accept 1–5 and validate)
function buildCheckinModal() {
  const modal = new ModalBuilder()
    .setCustomId('checkin_modal')
    .setTitle(`Today's Check-in (${isoDate()})`);

  const inputs = [];
  for (let i = 1; i <= 5; i++) {
    inputs.push(
      new TextInputBuilder()
        .setCustomId(`item${i}`)
        .setLabel(`Item ${i}`)
        .setPlaceholder(i <= 3 ? 'Required' : 'Optional')
        .setRequired(i <= 3) // first 3 required
        .setStyle(TextInputStyle.Short)
        .setMaxLength(140)
    );
  }

  const rows = inputs.map(inp => new ActionRowBuilder().addComponents(inp));
  modal.addComponents(...rows);
  return modal;
}

// 3) Post checklist into channel (and create a thread)
async function postChecklist(items, authorId) {
  const channel = await client.channels.fetch(CHANNEL_ID);
  if (!channel || channel.type !== ChannelType.GuildText) return;

  const dateTitle = new Date().toLocaleDateString('en-GB', {
    year: 'numeric', month: 'short', day: '2-digit'
  });

  const checklist = items.map(i => `- [ ] ${i}`).join('\n');

  const msg = await channel.send(
    `📌 <@${authorId}>'s Daily Check-In — ${dateTitle}\n${checklist}`
  );

  // Start a thread for discussion (optional)
  try {
    await msg.startThread({
      name: `Check-in ${dateTitle} — ${authorId}`,
      autoArchiveDuration: 1440, // 24h
    });
  } catch (e) {
    // If thread perms are missing, just ignore
  }

  return msg;
}

client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);

  // Schedule the daily reminder (Mon–Fri at 09:00 Kigali by default)
  cron.schedule(REMINDER_CRON, () => {
    sendDailyPrompt();
  }, { timezone: TIMEZONE });

  console.log(`⏰ Reminder scheduled with cron "${REMINDER_CRON}" (${TIMEZONE})`);
});

// Handle button → show modal
client.on(Events.InteractionCreate, async (interaction) => {
  try {
    // Slash command to open modal manually
    if (interaction.isChatInputCommand() && interaction.commandName === 'checkin') {
      const modal = buildCheckinModal();
      await interaction.showModal(modal);
      return;
    }

    // Button click to open modal
    if (interaction.isButton() && interaction.customId === 'open_checkin') {
      const modal = buildCheckinModal();
      await interaction.showModal(modal);
      return;
    }

    // Modal submission
    if (interaction.isModalSubmit() && interaction.customId === 'checkin_modal') {
      const raw = [
        interaction.fields.getTextInputValue('item1'),
        interaction.fields.getTextInputValue('item2'),
        interaction.fields.getTextInputValue('item3'),
        interaction.fields.getTextInputValue('item4') || '',
        interaction.fields.getTextInputValue('item5') || '',
      ];
      const items = raw
        .map(s => s.trim())
        .filter(Boolean)
        .slice(0, 5);

      if (items.length < 3) {
        await interaction.reply({ content: 'Please provide at least 3 items.', ephemeral: true });
        return;
      }

      const msg = await postChecklist(items, interaction.user.id);

      await interaction.reply({
        content: msg
          ? `✅ Posted your check-in in <#${CHANNEL_ID}>`
          : `❗ I couldn’t post to the team channel. Please check my permissions.`,
        ephemeral: true
      });
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable()) {
      await interaction.reply({ content: 'Something went wrong. Try again.', ephemeral: true }).catch(() => {});
    }
  }
});

client.login(DISCORD_TOKEN);
