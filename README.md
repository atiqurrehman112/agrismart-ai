# AgriSmart AI

AgriSmart AI is a Smart Agriculture Advisory System for farmers. It combines JWT authentication, weather data, AI chat guidance, disease advisory reports, irrigation rules, crop recommendations, and analytics in a Bootstrap-based web app.

## Features

- Landing page with agriculture-themed design
- Register, login, JWT auth, password hashing, protected pages
- Current weather dashboard using browser geolocation and OpenWeather
- 5-day forecast with temperature and humidity charts
- AI chatbot with Groq, speech recognition, and speech synthesis
- Improved AI advisor format with follow-up questions, safety notes, and short action plans
- Voice chat controls with mic start/stop state, listening status, voice reply toggle, stop-speaking button, and clearer speech output
- Image-assisted crop disease advisory with multer uploads
- Smart irrigation advice using weather inputs, soil rules, and AI explanation
- Crop recommendations for Pakistan climate and common crops
- Analytics cards, recent activity, and Chart.js visualization
- Dark/light theme stored in localStorage

## Tech Stack

- Frontend: HTML5, CSS3, Bootstrap 5, Vanilla JavaScript, Chart.js
- Backend: Node.js, Express.js, MongoDB, Mongoose
- Authentication: JWT and bcryptjs
- AI: Groq API
- Weather: OpenWeather API
- Voice: Browser Web Speech API

## Setup

1. Start MongoDB locally.
2. Create backend environment file:

```bash
cd backend
copy .env.example .env
```

3. Edit `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/agrismart_ai
JWT_SECRET=change_this_secret
GROQ_API_KEY=your_groq_api_key
OPENWEATHER_API_KEY=your_openweather_api_key
```

4. Install and run backend:

```bash
npm install
npm run dev
```

5. Open `frontend/index.html` with Live Server.

## API List

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/weather/current?lat=&lon=`
- `GET /api/weather/forecast?lat=&lon=`
- `POST /api/ai/chat`
- `GET /api/ai/history`
- `DELETE /api/ai/history`
- `POST /api/disease/analyze`
- `GET /api/disease/reports`
- `POST /api/irrigation/advice`
- `GET /api/irrigation/history`
- `POST /api/crops/recommend`
- `GET /api/crops/history`
- `GET /api/analytics/summary`

## Screenshots

Add screenshots here after running the app locally.
