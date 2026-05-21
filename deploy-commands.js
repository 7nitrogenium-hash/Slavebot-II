import "dotenv/config";
import { REST, Routes, SlashCommandBuilder } from "discord.js";

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("Missing DISCORD_TOKEN, CLIENT_ID, or GUILD_ID in .env.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName("get-code")
    .setDescription("Generate today's ZZQW access code.")
    .toJSON(),
];

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

try {
  console.log("Registering /get-code for this server...");
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  console.log("Done. /get-code is ready in your test server.");
} catch (error) {
  console.error("Failed to register slash commands:");
  console.error(error);
  process.exit(1);
}
