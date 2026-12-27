import { createBotIdentity } from "./bot/config.js";
import { senseBot } from "./bot/sense.js";
import { decideSurvival } from "./bot/decide_survival.js";
import { decideTargetsAndLoot } from "./bot/decide_loot.js";
import { decideCombatAndWander } from "./bot/decide_combat.js";
import { applyBotActions } from "./bot/act.js";

function updateBotAI(bot, room, now) {
  const ctx = senseBot(bot, room, now);
  if (!ctx) return;
  decideSurvival(ctx);
  decideTargetsAndLoot(ctx);
  decideCombatAndWander(ctx);
  applyBotActions(ctx);
}

export { createBotIdentity, updateBotAI };
