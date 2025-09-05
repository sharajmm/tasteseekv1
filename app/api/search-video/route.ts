import { NextRequest, NextResponse } from "next/server";

// Simple translation map for common Tamil dish names (expand as needed)
const tamilToEnglish: Record<string, string> = {
  ராசம்: "Rasam",
  சாம்பார்: "Sambar",
  இட்லி: "Idli",
  தோசை: "Dosa",
  பொங்கல்: "Pongal",
  வடை: "Vada",
  // Add more as needed
};

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    // Try to translate Tamil dish names to English for better video results
    let searchQuery = query;
    // If the query is in Tamil and matches a known dish, translate
    Object.entries(tamilToEnglish).forEach(([ta, en]) => {
      if (searchQuery.includes(ta)) {
        searchQuery = searchQuery.replace(ta, en);
      }
    });

    const response = await fetch(
      `https://serpapi.com/search.json?engine=youtube&search_query=${encodeURIComponent(
        searchQuery + " recipe tutorial"
      )}&api_key=${process.env.SERPAPI_KEY}`
    );

    if (!response.ok) {
      throw new Error("Failed to search videos");
    }

    const data = await response.json();

    if (data.video_results && data.video_results.length > 0) {
      const videoId = data.video_results[0].link.match(
        /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
      );
      if (videoId && videoId[1]) {
        return NextResponse.json({
          video_url: `https://www.youtube.com/embed/${videoId[1]}`,
        });
      }
    }

    return NextResponse.json({
      video_url: null,
    });
  } catch (error) {
    console.error("Error searching video:", error);
    return NextResponse.json({
      video_url: null,
    });
  }
}
