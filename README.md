# A Few Pools: bot status

The live bot's status reports and alert emails. **No code that runs the site or the bot lives here.**

- The bot sends a `repository_dispatch` event here every 30 minutes (`bot-heartbeat`) and for daily summaries / top-up alerts.
- `bot-heartbeat` is checked field by field (`scripts/clean-status.js`) and stored on the `bot-status` branch, which https://afewpools.com/bot.html reads.
- Summaries and alerts become issues/comments here, which GitHub emails to the owner.

The bot's GitHub token has access to **this repository only** (Contents: read and write), so it cannot change the website or the bot's code in `bawcejawn/A-Few-Pools`.
