import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { gitSwitchLines, isSessionHookOff, readSheetText } from "../lib/model-sheet.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mandate = readFileSync(join(root, "hooks", "session-start-context.md"), "utf8");
const switchesNote = readFileSync(join(root, "hooks", "session-start-git-switches.md"), "utf8").trimEnd();
const marker = "[pstack OMP instructions]";
const adapter = `${marker}
A pstack skill's URL is skill://pstack/<name> when OMP's skill list names pstack/<name>, and skill://<name> otherwise; read a file inside it as that URL followed by /<path>. Before following a pstack skill, read skill://poteto-mode/references/omp-tools.md, or skill://pstack/poteto-mode/references/omp-tools.md when the list names pstack/poteto-mode, for OMP tool and model mappings. Resolve every pstack:<name> skill in the following instructions by reading its URL. For example, read skill://poteto-mode for pstack:poteto-mode, or skill://pstack/poteto-mode when the list names pstack/poteto-mode. Do not read pstack skills by their absolute install path, which can sit in a folder the user restricted.`;

// Every turn, routing on or off, carries the sheet's git switch lines, since
// the agent never reads the sheet.
function instructions(routed, switches) {
  const parts = [adapter];
  if (routed) parts.push(mandate);
  if (switches.length > 0) parts.push(`${switchesNote}\n${switches.join("\n")}`);
  return parts.join("\n");
}

export default function pstack(omp) {
  omp.on("before_agent_start", (event, ctx) => {
    if (event.systemPrompt.some((section) => section.includes(marker))) return;
    const sheet = readSheetText(join(homedir(), ".omp", "pstack-models.md"));
    return { systemPrompt: [...event.systemPrompt, instructions(ctx.agent.kind === "main" && !isSessionHookOff(sheet), gitSwitchLines(sheet))] };
  });
}
