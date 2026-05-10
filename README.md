
# ELEOS AI - Background Mobility Assistant

ELEOS is a high-contrast Next.js application designed as a visual assistant for the visually impaired. It utilizes Genkit and Groq (Llama 3.2 Vision) to provide real-time spatial obstacle detection.

## 🚀 Deployment Guide

### 1. Get your API Keys
ELEOS primarily uses Groq's Vision capabilities for object detection.

- **Groq API Key**: Visit [Groq Console](https://console.groq.com/).
- **Gemini API Key** (Optional): Visit [Google AI Studio](https://aistudio.google.com/app/apikey) for fallback vision support.

### 2. Configure Environment Variables
In your Vercel Dashboard (or local `.env` file), add the following keys:

| Key | Value | Purpose |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | *Your Groq API Key* | Primary Vision Engine (Llama 3.2 Vision) |

### 3. Deploy
Push this code to GitHub and connect it to Vercel. 
**Important**: Ensure you are using HTTPS, as the Camera, Speech, and Vibration APIs require a secure origin.

## 🛠 Features for Accessibility

- **High Contrast Theme**: Pure black (`#000000`) and high-visibility yellow (`#FDE047`).
- **Spatial Clock Orientation**: Objects are announced relative to a 12-hour clock (e.g., "Wall at 11 o'clock").
- **Haptic Language Cycling**:
  - **English**: 1 pulse.
  - **Malay**: 2 pulses.
  - **Mandarin**: 3 pulses.
- **Intensive Warning System**: Rapid pulsing and firm "STOP" commands when an obstacle is less than 1.0m away in the center path.
- **Free Tier Optimized**: Scans every 15 seconds to stay safely within free-tier RPM limits.

## 📱 Browser & Mobile Usage
- **Journey Mode**: Tap "START" to begin. 
- **Wake Lock**: The app uses the Wake Lock API to prevent the screen from turning off while a journey is active.
- **Background Limitations**: Keep the tab active on mobile browsers to ensure continuous audio feedback.
