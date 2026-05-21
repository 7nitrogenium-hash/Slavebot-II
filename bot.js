import "dotenv/config";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { createCode, formatDuration, getActiveOnlineDate, msUntilNextOnlineDay } from "./zzqw.js";

const { DISCORD_TOKEN, TARGET_CHANNEL_ID, PUBLIC_REPLY } = process.env;

if (!DISCORD_TOKEN) {
  console.error("Missing DISCORD_TOKEN in .env.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  if (interaction.commandName !== "get-code") {
    return;
  }

  const shouldReplyPublicly = String(PUBLIC_REPLY || "true").toLowerCase() === "true";
  const replyOptions = shouldReplyPublicly ? {} : { flags: MessageFlags.Ephemeral };

  if (TARGET_CHANNEL_ID && interaction.channelId !== TARGET_CHANNEL_ID) {
    await interaction.reply({
      content: "Please use this command in the Get-code channel.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply(replyOptions);

  try {
    const dateParts = await getActiveOnlineDate();
    const code = createCode(dateParts);
    const resetIn = formatDuration(msUntilNextOnlineDay(dateParts));

    await interaction.editReply({
      content: [
        `Access code: \`${code}\``,
        `Daily reset in: ${resetIn}`,
      ].join("\n"),
    });
  } catch (error) {
    await interaction.editReply("Unable to generate a code right now. Please try again.");
    console.error(error);
  }
});

client.login(DISCORD_TOKEN);
