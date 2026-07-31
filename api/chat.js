export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  // Retrieve API Key from Vercel Environment Variables
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: {
        message: 'GEMINI_API_KEY environment variable is not configured on Vercel. Go to Project Settings -> Environment Variables in Vercel to set it.'
      }
    });
  }

  const { contents, systemInstruction } = req.body;

  // Supported model endpoints to attempt in sequence
  const candidateModels = [
    'gemini-3-flash-preview',
    'gemini-2.5-flash',
    'gemini-2.0-flash'
  ];

  let lastError = null;

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, systemInstruction })
      });

      const data = await response.json();

      if (response.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        return res.status(200).json(data);
      } else if (data?.error?.message) {
        lastError = data.error.message;
      }
    } catch (err) {
      lastError = err.message;
    }
  }

  return res.status(500).json({
    error: { message: lastError || 'All Gemini model attempts failed.' }
  });
}
