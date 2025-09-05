import { NextRequest, NextResponse } from "next/server";
import { tryMultipleModels } from "@/lib/ai-fallback";

// Fallback recipe generator when AI is unavailable
function generateFallbackRecipe(
  ingredients: string,
  mealType: string,
  dietaryFilters: string[],
  serveCount: number
) {
  const ingredientList = ingredients.split(",").map((i: string) => i.trim());
  const isVegetarian = dietaryFilters.includes("vegetarian");
  const isVegan = dietaryFilters.includes("vegan");

  let title = `${
    mealType.charAt(0).toUpperCase() + mealType.slice(1)
  } with ${ingredientList.slice(0, 2).join(" and ")} (Serves ${serveCount})`;

  let steps = [
    "Wash and prepare all ingredients according to your preference.",
    "Heat a pan or pot over medium heat.",
  ];

  if (mealType.toLowerCase().includes("breakfast")) {
    steps.push("Cook ingredients together for a healthy breakfast dish.");
  } else if (
    mealType.toLowerCase().includes("lunch") ||
    mealType.toLowerCase().includes("dinner")
  ) {
    steps.push("Sauté the ingredients together, seasoning as desired.");
    steps.push("Cook until all ingredients are tender and well combined.");
  } else {
    steps.push("Combine ingredients using your preferred cooking method.");
  }

  steps.push("Taste and adjust seasoning as needed.", "Serve hot and enjoy!");

  return {
    title,
    ingredients_list: ingredientList,
    steps_list: steps,
    nutrition: {
      calories: "300-400",
      protein: isVegan ? "10-15g" : "15-25g",
      carbs: "25-35g",
      fat: "10-18g",
    },
    serveCount,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ingredients, mealType, dietaryFilters, serveCount, language } =
      body;

    const dietaryText =
      dietaryFilters.length > 0
        ? `, dietary filters: ${dietaryFilters.join(", ")}`
        : "";
    const serveCountText = serveCount ? `, for ${serveCount} servings` : "";
    const lang = language === "ta" ? "Tamil" : "English";

    let exampleJson;
    if (language === "ta") {
      exampleJson =
        '{\n  "title": "உருளைக்கிழங்கு மசாலா (Serves 2)",\n  "ingredients_list": [\n    "உருளைக்கிழங்கு - 500 கிராம்",\n    "மிளகாய் தூள் - 2 டீஸ்பூன்",\n    "உப்பு - தேவையான அளவு"\n  ],\n  "steps_list": [\n    "உருளைக்கிழங்கை வேகவைத்து உருட்டவும்.",\n    "மசாலா மற்றும் உப்பை சேர்த்து கிளறவும்.",\n    "சூடாக பரிமாறவும்."\n  ],\n  "nutrition": {\n    "calories": "300",\n    "protein": "5g",\n    "carbs": "60g",\n    "fat": "2g"\n  },\n  "serveCount": 2\n}';
    } else {
      exampleJson =
        '{\n  "title": "Potato Masala (Serves 2)",\n  "ingredients_list": [\n    "potato - 500g",\n    "chili powder - 2 tsp",\n    "salt - as needed"\n  ],\n  "steps_list": [\n    "Boil the potatoes.",\n    "Add chili powder and salt, then mix.",\n    "Serve hot."\n  ],\n  "nutrition": {\n    "calories": "300",\n    "protein": "5g",\n    "carbs": "60g",\n    "fat": "2g"\n  },\n  "serveCount": 2\n}';
    }
    const prompt = `You are a recipe generator. Given ingredients: ${ingredients}, meal type: ${mealType}${dietaryText}${serveCountText}, suggest a recipe in ${lang} language. Generate the recipe for exactly ${serveCount} servings: include specific ingredient quantities (e.g., "potato - 500g") and scale all ingredient quantities and instructions for this number of servings. Respond ONLY with valid JSON, no explanation, no markdown, no extra text. Use the exact field names below. Example: ${exampleJson}`;

    try {
      const data = await tryMultipleModels(
        [
          {
            role: "user",
            content: prompt,
          },
        ],
        800
      );

      const recipeText = data?.choices?.[0]?.message?.content;

      if (!recipeText || typeof recipeText !== "string") {
        return NextResponse.json(
          { error: "No recipe content received from AI service" },
          { status: 500 }
        );
      }

      // Remove code fences if present
      let cleanedText = recipeText.trim();
      if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText
          .replace(/^```[a-zA-Z]*\s*/, "")
          .replace(/```$/, "")
          .trim();
      }

      // Extract JSON from the cleaned response - try multiple methods
      let recipe;
      try {
        recipe = JSON.parse(cleanedText);
      } catch (err) {
        // Second try: Extract JSON from within the text
        const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            recipe = JSON.parse(jsonMatch[0]);
          } catch (parseErr) {
            return NextResponse.json(
              {
                error: "Failed to parse JSON from AI response",
                rawResponse: cleanedText,
              },
              { status: 500 }
            );
          }
        } else {
          return NextResponse.json(
            {
              error: "No valid JSON found in AI response",
              rawResponse: cleanedText,
            },
            { status: 500 }
          );
        }
      }

      // Validate required fields
      if (!recipe.title || !recipe.ingredients_list || !recipe.steps_list) {
        return NextResponse.json(
          {
            error: "Invalid recipe format received from AI",
            rawResponse: cleanedText,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(recipe);
    } catch (aiError) {
      // If all AI models fail, return a basic recipe template
      console.log("ℹ️ Using fallback recipe template");

      // Create a basic recipe based on ingredients provided
      // Fallback: If Tamil, return a simple Tamil message, else default
      let basicRecipe;
      if (language === "ta") {
        basicRecipe = {
          title: "இந்திய உணவு (சேவை: " + (serveCount || 1) + ")",
          ingredients_list: ["உருளைக்கிழங்கு", "தக்காளி"],
          steps_list: [
            "அனைத்து பொருட்களையும் சுத்தம் செய்து வெட்டவும்.",
            "ஒரு பாத்திரத்தில் சேர்த்து சமைக்கவும்.",
            "சுவைக்க உப்பு சேர்க்கவும்.",
            "சூடாக பரிமாறவும்.",
          ],
          nutrition: {
            calories: "300-400",
            protein: "10-15g",
            carbs: "25-35g",
            fat: "10-18g",
          },
          serveCount: serveCount || 1,
          message: "AI சேவை கிடைக்கவில்லை. அடிப்படை தமிழ் சமையல் வழிகாட்டி.",
          isFallback: true,
        };
      } else {
        basicRecipe = generateFallbackRecipe(
          ingredients,
          mealType,
          dietaryFilters || [],
          serveCount || 1
        );
      }

      return NextResponse.json({
        ...basicRecipe,
        message:
          "AI service temporarily unavailable. Basic recipe template provided.",
        isFallback: true,
      });
    }
  } catch (error) {
    console.error("Error generating recipe:", error);
    return NextResponse.json(
      {
        error: "Failed to generate recipe",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
