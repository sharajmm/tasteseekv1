# TasteSeek Recipe App 🍳

A Next.js recipe recommendation app that uses AI to suggest foods and generate detailed recipes based on your ingredients and preferences.

## ✨ Features

- **AI-Powered Recommendations**: Get personalized food suggestions using advanced AI models
- **Recipe Generation**: Complete recipes with ingredients, instructions, and tips
- **Fallback System**: Reliable service with backup AI models and static recommendations
- **Recipe Storage**: Save and manage your favorite recipes with Firebase
- **Responsive Design**: Works perfectly on all devices

## 🚀 Live Demo

- **Vercel**: [Your deployed URL will be here]
- **Netlify**: [Your deployed URL will be here]

## 🛠️ Tech Stack

- **Frontend**: Next.js 15.5.0, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Node.js
- **AI Models**: OpenRouter API (Mistral Nemo + Gemini 2.0)
- **Database**: Firebase Firestore
- **Deployment**: Vercel / Netlify

## ⚡ Quick Start

### Prerequisites

- Node.js 18+
- OpenRouter API account (50 free requests/day)
- Firebase project
- SerpAPI account (optional)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/sharajmm/tasteseek.git
   cd tasteseek
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Fill in your API keys:

   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   SERPAPI_KEY=your_serpapi_key_here
   NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
   # ... other Firebase config
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open http://localhost:3000**

## 🌐 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Connect your GitHub repo to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically on push

### Netlify

1. Build the project: `npm run build`
2. Deploy the `out` folder to Netlify
3. Add environment variables in Netlify dashboard

## 🔧 Configuration

### AI Models Used

- **Primary**: `mistralai/mistral-nemo:free` - Fast and reliable
- **Backup**: `google/gemini-2.0-flash-exp:free` - Google's latest

### Rate Limits

- 50 OpenRouter requests/day (free tier)
- ~25 complete recipe generations per day
- Automatic fallback to static recommendations when rate limited

## 📁 Project Structure

```
├── app/
│   ├── api/           # API routes
│   ├── saved/         # Saved recipes page
│   └── ...
├── components/        # React components
├── lib/              # Utility functions
│   ├── ai-fallback.ts # AI model management
│   ├── firebase.ts    # Firebase config
│   └── ...
├── types/            # TypeScript types
└── ...
```

## 🐛 Troubleshooting

### Common Issues

**"Network Error" / "Cannot get recommendations"**

- Check if OPENROUTER_API_KEY is set correctly
- Verify you haven't exceeded rate limits (50 requests/day)
- Fallback system should provide static recommendations

**Build fails on deployment**

- Ensure all environment variables are set in deployment platform
- Check that Firebase config is complete

**API routes not working**

- Remove `output: 'export'` from next.config.js if present
- API routes require server-side rendering

## 📊 Performance

- **Recipe Generation**: ~6 seconds with AI, instant with fallbacks
- **Recommendations**: ~3 seconds with AI, instant with fallbacks
- **Progressive Loading**: Recipe appears in sections for better UX

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Open a Pull Request

## 📄 License

MIT License - feel free to use this project for learning and development.

---

**Built by Sharaj mm**
