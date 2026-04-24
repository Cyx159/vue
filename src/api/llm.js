export async function chatWithModel(messages, options = {}) {
  const response = await fetch('/api/llm/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      apiKey: options.apiKey,
      baseUrl: options.baseUrl,
      model: options.model
    })
  });

  // 先获取文本，避免直接调用 .json() 导致解析错误
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    const preview = text.substring(0, 200);
    if (preview.includes('ECONNREFUSED') || preview.includes('proxy error')) {
      throw new Error('无法连接代理后端，请先启动 `npm run dev:server` (默认端口 3001)');
    }
    throw new Error(`后端返回了无效的 JSON: ${preview}`);
  }

  if (!response.ok) {
    throw new Error(data?.error || `LLM 请求失败 (${response.status})`);
  }

  return data;
}