# C.V. Raman Voice Bot - Local Setup

## Quick Setup Instructions

1. **Download all project files** to a folder on your computer
2. **Open Command Prompt/Terminal** in that folder
3. **Create package.json** (copy the content below)
4. **Create .env file** with your API keys
5. **Install and run**

## Step 1: Create package.json file
Create a file named `package.json` in your project folder with this content:

```json
{
  "name": "cv-raman-voice-bot",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "concurrently \"npm run server\" \"npm run client\"",
    "server": "tsx watch server/index.ts",
    "client": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "@google/generative-ai": "^0.24.1",
    "@tanstack/react-query": "^5.60.5",
    "express": "^4.21.2",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "wouter": "^3.3.5",
    "zod": "^3.24.2",
    "drizzle-orm": "^0.39.1",
    "lucide-react": "^0.453.0",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.6.0",
    "multer": "^2.0.1",
    "node-fetch": "^3.3.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.16.11",
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.2",
    "typescript": "^5.6.3",
    "tsx": "^4.19.1",
    "vite": "^5.4.14",
    "tailwindcss": "^3.4.17",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.47",
    "concurrently": "^8.2.2"
  }
}
```

## Step 2: Create .env file
Create a file named `.env` in your project folder:

```
GEMINI_API_KEY=your_gemini_api_key_here
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
```

## Step 3: Install dependencies
```bash
npm install
```

## Step 4: Run the application
```bash
npm run dev
```

The app will be available at `http://localhost:5000`

## Troubleshooting

If you get "ENOENT" error:
1. Make sure you're in the correct folder with package.json
2. Delete node_modules folder if it exists
3. Run `npm cache clean --force`
4. Run `npm install` again

If ports are busy:
- Change port in server/index.ts or kill other processes using port 5000

## Alternative Simple Run
If npm dev doesn't work, try:
```bash
npx tsx server/index.ts
```

This will start just the server, and you can access the built frontend files.