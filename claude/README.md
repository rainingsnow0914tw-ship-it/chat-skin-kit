# chat-skin-kit (Claude desktop app plugin)

Gives Claude desktop chats a LINE-style layout: your messages on the right in a colored bubble with your avatar, the AI on the left with a blinking avatar, a name tag and normal Markdown. Outfits change daily (seasonal looks inside their dates), the AI's face follows the mood of its reply, and a golden pocket watch above the prompt shows how much of the usage limit is left.

Edit `hooks/config.ts` for names, colors, time zone and mood keywords. Pictures are generated from `../wardrobe-room/catalog.js` by `../tools/build_claude_avatars.py`. Full guide (Japanese + English): [../README.md](../README.md).

Install (from the folder that contains `.claude-plugin/marketplace.json`):

```text
claude plugin marketplace add <path-to-chat-skin-kit>
claude plugin install chat-skin-kit@chat-skin-kit
```
