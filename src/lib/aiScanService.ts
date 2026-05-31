import { compressImage, getDefaultUsageHours, getIconNameForCategory, DeviceTemplate } from './deviceUtils';

export async function scanDeviceImage(file: File, apiKey: string): Promise<DeviceTemplate> {
  const { base64 } = await compressImage(file);

  const prompt = `Identify this electronic device. Reply with a JSON object strictly containing: 
  {
    "name": "Short general name (e.g. TV, Laptop)", 
    "brand": "Brand if visible, else empty", 
    "type": "Model/Type if visible, else empty", 
    "category": "Pick one matching categories (TV, Laptop, PC, AC, Kulkas, Mesin Cuci, Dapur, Rumah Tangga, Gaming, Monitor, Audio)",
    "wattage": estimated wattage in numbers
  }. Do not wrap the JSON in markdown blocks like \`\`\`json. Return raw JSON only.`;

  // Note: This API call is currently client-side and poses a security risk.
  // It should be moved to a backend proxy.
  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: base64,
                },
              },
            ],
          },
        ],
        max_tokens: 1024,
        temperature: 1,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  let result: any = {};
  if (text) {
    try {
      const cleanedText = text.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/\s*```$/, "").trim();
      result = JSON.parse(cleanedText);
    } catch (parseErr) {
      console.error("JSON parsing error:", parseErr, "Raw text:", text);
      result = JSON.parse(text);
    }
  }

  const detectedCategory = result.category || 'Custom';
  const detectedName = result.name || 'Scanned Device';
  
  return {
    name: detectedName,
    category: detectedCategory,
    wattage: Number(result.wattage) || 100,
    dailyUsageHours: getDefaultUsageHours(detectedCategory),
    iconName: getIconNameForCategory(detectedCategory),
    brand: result.brand,
    type: result.type
  };
}
