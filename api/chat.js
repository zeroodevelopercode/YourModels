import { createClient } from '@supabase/supabase-js';

const models = [
  { id: 'z-ai/glm-5.3:free', provider: 'openrouter' },
  { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', provider: 'openrouter' },
  { id: 'gemini-3.5-flash-lite', provider: 'google' }
];
const system = 'You are YourModels, a helpful coding assistant. Use the conversation history and respond in the user language.';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Login required' });
  const url = process.env.SUPABASE_URL || 'https://gbjotwqzqxivwxjsxtde.supabase.co';
  const anon = process.env.SUPABASE_ANON_KEY || 'sb_publishable_8TqCvtH0qtYpgVnSFbfyqw_sjGlpS9Q';
  try {
    const { data, error } = await createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } }).auth.getUser(token);
    if (error || !data.user) return res.status(401).json({ error: 'Invalid session' });
  } catch { return res.status(503).json({ error: 'Authentication unavailable' }); }
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 60 ||
      messages.some(m => !m || !['user','assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 16000) ||
      messages.at(-1).role !== 'user' || messages.reduce((n,m)=>n+m.content.length,0)>100000)
    return res.status(400).json({ error: 'Invalid conversation' });
  const start = Number.isInteger(req.body?.start) && req.body.start >= 0 && req.body.start < models.length ? req.body.start : 0;
  for (let i=0; i<models.length; i++) {
    const model = models[(start+i)%models.length];
    const key = model.provider === 'google' ? process.env.GEMINI_API_KEY : process.env.OPENROUTER_API_KEY;
    if (!key) continue;
    try {
      let response;
      if (model.provider === 'openrouter') {
        response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method:'POST', headers:{ Authorization:'Bearer '+key, 'Content-Type':'application/json' },
          body:JSON.stringify({ model:model.id, messages:[{role:'system',content:system},...messages], max_tokens:4096 }),
          signal:AbortSignal.timeout(18000)
        });
      } else {
        response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model.id+':generateContent', {
          method:'POST', headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
          body:JSON.stringify({systemInstruction:{parts:[{text:system}]}, contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:4096}}),
          signal:AbortSignal.timeout(18000)
        });
      }
      if (!response.ok) continue;
      const json = await response.json();
      const answer = model.provider === 'google' ? json.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('') : json.choices?.[0]?.message?.content;
      if (typeof answer === 'string' && answer.trim()) return res.status(200).json({ answer, model:model.id, index:(start+i)%models.length });
    } catch { /* Try the next provider without exposing credentials. */ }
  }
  return res.status(503).json({ error:'Semua model sedang tidak tersedia. Coba lagi nanti.' });
}
