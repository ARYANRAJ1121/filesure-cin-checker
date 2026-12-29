# AI chats

## Claude Code (this project's build session)

- **[claude-code-session.md](claude-code-session.md)**: the full conversation in which this project was researched, designed, built, tested and deployed.

### How it was produced

1. The session was exported with the Claude desktop app's own **Export** feature (a zip containing `transcript.jsonl`).
2. [`convert.mjs`](convert.mjs) turned it into Markdown **mechanically**. Nothing was written or rewritten by AI.

### What the Markdown contains

| Kept word for word | Left out |
|---|---|
| Every message I typed | Tool calls and tool results (commands, file edits, test output) |
| Every visible text reply from Claude | Internal app records |
| | Images: 5 screenshots of the task email and pages, marked `[images attached, not included]` |
| | Text the app adds to messages automatically (`<system-reminder>` blocks) |
| | The app's own summary at the point where the conversation hit its length limit (marked in the file) |

**Redaction:** my email address is replaced with `[email redacted]`. In this export it only appeared in parts that are left out anyway, so no message text was changed.

The code changes themselves are in this repository's git history.
