"use client";

import { useState } from "react";
import { Recipe } from "@/types/recipe";
import RecipeForm from "@/components/RecipeForm";
import RecipeDisplay from "@/components/RecipeDisplay";

export default function Home() {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleGenerateRecipe = async (data: {
    ingredients: string;
    mealType: string;
    dietaryFilters: string[];
    serveCount: number;
    language?: "en" | "ta";
  }) => {
    setIsLoading(true);

    try {
      // Generate recipe first
      const recipeResponse = await fetch("/api/generate-recipe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!recipeResponse.ok) {
        const errorData = await recipeResponse.json();
        throw new Error(errorData.error || "Failed to generate recipe");
      }

      const recipeData = await recipeResponse.json();

      // Set the basic recipe first (so user sees it immediately)
      const basicRecipe: Recipe = {
        ...recipeData,
        image_url: "",
        video_url: "",
      };
      setRecipe(basicRecipe);

      // Clean the recipe title for image/video search (remove serve count info)
      const cleanTitle = recipeData.title
        .replace(/\s*\(Serves?\s*\d+\)/i, "")
        .trim();

      Promise.allSettled([
        fetch("/api/search-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: cleanTitle }),
        }).then((res) => res.json()),

        fetch("/api/search-video", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: cleanTitle }),
        }).then((res) => res.json()),
      ]).then(([imageResult, videoResult]) => {
        const completeRecipe: Recipe = {
          ...recipeData,
          image_url:
            imageResult.status === "fulfilled"
              ? imageResult.value.image_url || ""
              : "",
          video_url:
            videoResult.status === "fulfilled"
              ? videoResult.value.video_url || ""
              : "",
        };
        setRecipe(completeRecipe);
      });
    } catch (error) {
      console.error("Error generating recipe:", error);
      alert(
        `Failed to generate recipe: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveRecipe = async (recipeToSave: Recipe) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/save-recipe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(recipeToSave),
      });

      if (!response.ok) {
        throw new Error("Failed to save recipe");
      }

      alert("Recipe saved successfully!");
    } catch (error) {
      console.error("Error saving recipe:", error);
      alert("Failed to save recipe. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Turn Your Ingredients Into Amazing Recipes
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Simply enter your available ingredients and let our AI create
          personalized recipes just for you.
        </p>
      </div>

      <RecipeForm onSubmit={handleGenerateRecipe} isLoading={isLoading} />

      {recipe && (
        <div className="mt-12">
          <RecipeDisplay
            recipe={recipe}
            onSave={handleSaveRecipe}
            isSaving={isSaving}
          />
        </div>
      )}
    </div>
  );
}
