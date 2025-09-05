import { NextRequest, NextResponse } from "next/server";
import { tryMultipleModels } from "@/lib/ai-fallback";

// Fallback recommendations when API is rate limited
function getFallbackRecommendations(
  cuisine: string,
  ingredients: string
): string[] {
  const fallbacks = {
    indian: [
      "Butter Chicken",
      "Biryani",
      "Dal Tadka",
      "Paneer Tikka",
      "Samosas",
    ],
    italian: [
      "Spaghetti Carbonara",
      "Margherita Pizza",
      "Chicken Parmesan",
      "Lasagna",
      "Risotto",
    ],
    chinese: [
      "Fried Rice",
      "Sweet and Sour Chicken",
      "Lo Mein",
      "Kung Pao Chicken",
      "Dumplings",
    ],
    mexican: [
      "Tacos",
      "Quesadillas",
      "Burrito Bowl",
      "Enchiladas",
      "Guacamole",
    ],
    thai: [
      "Pad Thai",
      "Green Curry",
      "Tom Yum Soup",
      "Mango Sticky Rice",
      "Thai Basil Chicken",
    ],
    american: [
      "Burger",
      "Mac and Cheese",
      "BBQ Ribs",
      "Grilled Chicken",
      "Caesar Salad",
    ],
    french: [
      "Coq au Vin",
      "French Onion Soup",
      "Ratatouille",
      "Croissants",
      "Beef Bourguignon",
    ],
    japanese: ["Sushi", "Ramen", "Teriyaki Chicken", "Miso Soup", "Tempura"],
  };

  const cuisineKey = cuisine.toLowerCase() as keyof typeof fallbacks;
  return fallbacks[cuisineKey] || fallbacks.american;
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    message:
      "recommend-foods API is reachable. Use POST to get recommendations.",
  });
}

export async function POST(request: NextRequest) {
  try {
    // Check if API key exists
    if (!process.env.OPENROUTER_API_KEY) {
      console.error("OPENROUTER_API_KEY is not set");
      return NextResponse.json(
        { error: "API configuration error. Please check server settings." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { cuisine, ingredients } = body;

    if (!cuisine || !ingredients) {
      return NextResponse.json(
        { error: "Missing required parameters: cuisine and ingredients" },
        { status: 400 }
      );
    }

    const prompt = `Suggest 3 to 5 popular foods or dishes from the ${cuisine} cuisine that use the following ingredients: ${ingredients}. Only return a JSON array of food names.`;

    try {
      const data = await tryMultipleModels(
        [
          {
            role: "user",
            content: prompt,
          },
        ],
        500
      );

      const foodText = data?.choices?.[0]?.message?.content;

      if (!foodText) {
        console.error("No content in API response:", data);
        return NextResponse.json(
          { error: "No response from AI service" },
          { status: 500 }
        );
      }

      // Clean up the response text
      let cleanedText = typeof foodText === "string" ? foodText.trim() : "";
      if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText
          .replace(/^```[a-zA-Z]*\s*/, "")
          .replace(/```$/, "")
          .trim();
      }
      let foods;
      try {
        const parsed = JSON.parse(cleanedText);
        if (Array.isArray(parsed)) {
          foods = parsed;
        } else if (parsed && typeof parsed === "object") {
          // Look for any array values in the object (regardless of key name)
          const arrayValues = Object.values(parsed).filter((v) =>
            Array.isArray(v)
          );

          if (arrayValues.length > 0) {
            // Use the first array found
            foods = arrayValues[0] as string[];
          } else if (Array.isArray(parsed.Foods)) {
            // Fallback: check for 'Foods' key specifically
            foods = parsed.Foods;
          } else {
            // If object values are strings, use them; otherwise, use keys
            const values = Object.values(parsed).filter(
              (v) => typeof v === "string" && v.trim()
            );
            if (values.length > 0) {
              foods = values;
            } else {
              foods = Object.keys(parsed);
            }
          }
        }
      } catch (parseErr) {
        console.error("Failed to parse food list:", cleanedText);
        // Fallback: try to extract food names from text
        const lines = cleanedText.split("\n").filter((line) => line.trim());
        foods = lines
          .map((line) =>
            line
              .replace(/^\d+\.\s*/, "")
              .replace(/^[-*]\s*/, "")
              .trim()
          )
          .filter((food) => food && food.length > 0);

        if (foods.length === 0) {
          return NextResponse.json(
            { error: "Failed to parse AI response", rawResponse: cleanedText },
            { status: 500 }
          );
        }
      }

      return NextResponse.json({ foods });
    } catch (aiError) {
      // If all AI models fail, return fallback recommendations
      console.log("ℹ️ Using fallback food recommendations");
      return NextResponse.json(
        {
          foods: getFallbackRecommendations(cuisine, ingredients),
          message:
            "AI service temporarily unavailable. Showing popular dishes instead.",
          isFallback: true,
        },
        { status: 200 }
      );
    }
  } catch (error) {
    console.error("Error getting food recommendations:", error);
    return NextResponse.json(
      {
        error: "Failed to get food recommendations",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
