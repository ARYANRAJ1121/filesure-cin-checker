// Converts a Claude Code session export (transcript.jsonl) to Markdown, keeping ONLY:
//   - messages the user typed, and
//   - Claude's visible text replies,
// copied word for word, in the order they appear in the export.
//
// Left out: tool calls and their results, internal app records, and images (a placeholder
// marks where each image was). Text the app attaches to a message (<system-reminder> blocks)
// is removed from user messages. The user's git email is replaced with "[email redacted]".
//
// Usage: node ai-chats/convert.mjs <path/to/transcript.jsonl> <output.md>
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node ai-chats/convert.mjs <transcript.jsonl> <output.md>');

const email = execSync('git config user.email', { encoding: 'utf8' }).trim();
const redact = (s) => (email ? s.split(email).join('[email redacted]') : s);
const stripReminders = (s) => s.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim();

const records = readFileSync(input, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const out = ['# Claude Code session: CIN & LLPIN checker', '', 'Exported with the Claude app’s Export, converted by `ai-chats/convert.mjs`. See `ai-chats/README.md`.', ''];
let userCount = 0;
let replyCount = 0;

for (const r of records) {
  const m = r.message;
  if (!m || (r.type !== 'user' && r.type !== 'assistant')) continue;
  const blocks = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content;

  if (r.type === 'user') {
    if (r.isMeta || blocks.some((b) => b.type === 'tool_result')) continue;
    if (r.isCompactSummary) {
      out.push('---', '', '*[The conversation reached its length limit here and was summarised by the app. The summary is not included.]*', '');
      continue;
    }
    const text = stripReminders(blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n\n'));
    const images = blocks.filter((b) => b.type === 'image').length;
    if (!text && images === 0) continue;
    userCount++;
    out.push('---', '', `## User · ${r.timestamp ?? ''}`, '');
    if (images) out.push(`*[${images} image${images > 1 ? 's' : ''} attached, not included]*`, '');
    if (text) out.push(redact(text), '');
  } else {
    const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n\n').trim();
    if (!text) continue;
    replyCount++;
    out.push(`### Claude · ${r.timestamp ?? ''}`, '', redact(text), '');
  }
}

writeFileSync(output, out.join('\n'), 'utf8');
console.log(`${userCount} user messages, ${replyCount} Claude replies → ${output}`);
