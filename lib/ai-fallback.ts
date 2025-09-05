// Simplified: Just 2 reliable models (main + backup)
export const FREE_MODELS = [
  "mistralai/mistral-nemo:free", // Main: Fast and reliable
  "google/gemini-2.0-flash-exp:free", // Backup: Google's latest
] as const;

// Function to try multiple models until one works
export async function tryMultipleModels(
  messages: Array<{ role: string; content: string }>,
  maxTokens: number = 500
): Promise<any> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }

  for (const model of FREE_MODELS) {
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": process.env.VERCEL_URL
              ? `https://${process.env.VERCEL_URL}`
              : "http://localhost:3000",
            "X-Title": "TasteSeek Recipe App",
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.7,
            max_tokens: maxTokens,
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Using AI model: ${model.split("/")[1]}`);
        return data;
      } else if (response.status === 429) {
        // Rate limited - try backup model
        console.log(`⏰ ${model.split("/")[1]} rate limited, trying backup...`);
        continue;
      } else {
        // Other error - try backup model
        console.log(`⚠️ ${model.split("/")[1]} unavailable, trying backup...`);
        continue;
      }
    } catch (error) {
      // Try next model silently
      continue;
    }
  }

  // Both models failed - this is expected when using fallbacks
  console.log("🔄 Both AI models unavailable, using fallback system");
  throw new Error("Both main and backup models are unavailable");
}
