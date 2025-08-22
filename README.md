# Exec Assistant

Exec Assistant is a Discord bot that helps teams share daily check-in items via direct messages and posts them to a team channel. It uses scheduled reminders, interactive modals, and threads for daily check-ins.

## Features

- **Daily Reminders:** Sends a DM prompt to a specific user each weekday morning.
- **Check-in Modal:** Collects 3–5 daily items from the user via a Discord modal.
- **Team Sharing:** Posts the checklist to a designated channel and starts a discussion thread.
- **Slash Command:** `/checkin` command to open the check-in form manually.
- **Configurable Schedule:** Uses cron syntax and timezone settings.

## Setup

1. **Clone the repository and install dependencies:**
   ```sh
   npm install
   ```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env` and fill in your Discord bot credentials and IDs.
   - Required variables:
     - `DISCORD_TOKEN`
     - `CLIENT_ID`
     - `GUILD_ID`
     - `CHANNEL_ID`
     - `USER_ID`
     - `REMINDER_CRON` (default: `0 9 * * 1-5`)
     - `TIMEZONE` (default: `Africa/Kigali`)

3. **Register the slash command:**
   ```sh
   node deploy-command.js
   ```

4. **Start the bot:**
   ```sh
   node index.js
   ```

## Usage

- The bot will DM the specified user each weekday at the scheduled time.
- The user fills out the check-in modal (at least 3 items required).
- The bot posts the checklist in the team channel and starts a thread.
- Anyone can use `/checkin` to open the form manually.

## Dependencies

- [discord.js](https://discord.js.org/)
- [dotenv](https://www.npmjs.com/package/dotenv)
- [node-cron](https://www.npmjs.com/package/node-cron)

## Files

- [`index.js`](index.js): Main bot logic.
- [`deploy-command.js`](deploy-command.js): Registers the slash command.
- `.env`: Environment variables (not committed).
- `.gitignore`: Ignores `.env` and `node_modules`.

##