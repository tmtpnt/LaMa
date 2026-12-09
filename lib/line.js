export async function push(to, text) {
  if (!to) return;
  try {
    await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.LINE_BOT_TOKEN },
      body: JSON.stringify({ to, messages: [{ type: 'text', text: text.slice(0, 4900) }] })
    });
  } catch {}
}
