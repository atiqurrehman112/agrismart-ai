const express = require('express');
const axios = require('axios');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const baseUrl = 'https://api.openweathermap.org/data/2.5';

const requireWeatherKey = () => {
  if (!process.env.OPENWEATHER_API_KEY) {
    const error = new Error('OpenWeather API key is missing. Add OPENWEATHER_API_KEY in backend/.env to enable weather data.');
    error.status = 500;
    throw error;
  }
};

const simplifyCurrent = (data) => ({
  city: data.name,
  temperature: data.main?.temp,
  feelsLike: data.main?.feels_like,
  humidity: data.main?.humidity,
  windSpeed: data.wind?.speed,
  condition: data.weather?.[0]?.description || 'Unavailable',
  icon: data.weather?.[0]?.icon,
  rain: data.rain?.['1h'] || data.rain?.['3h'] || 0,
  coordinates: data.coord
});

const simplifyForecast = (data) => ({
  city: data.city?.name,
  country: data.city?.country,
  list: (data.list || []).map((item) => ({
    dateTime: item.dt_txt,
    timestamp: item.dt,
    temperature: item.main?.temp,
    feelsLike: item.main?.feels_like,
    humidity: item.main?.humidity,
    windSpeed: item.wind?.speed,
    condition: item.weather?.[0]?.description || 'Unavailable',
    icon: item.weather?.[0]?.icon,
    rain: item.rain?.['3h'] || 0,
    pop: item.pop || 0
  }))
});

router.get('/current', protect, async (req, res) => {
  try {
    requireWeatherKey();
    const { lat, lon, city } = req.query;
    if ((!lat || !lon) && !city) return res.status(400).json({ message: 'Provide lat/lon or a city name' });

    const response = await axios.get(`${baseUrl}/weather`, {
      params: city
        ? { q: city, appid: process.env.OPENWEATHER_API_KEY, units: 'metric' }
        : { lat, lon, appid: process.env.OPENWEATHER_API_KEY, units: 'metric' }
    });

    res.json(simplifyCurrent(response.data));
  } catch (error) {
    res.status(error.status || 500).json({ message: error.status ? error.message : 'Unable to fetch current weather. Check your location or city name.', error: error.message });
  }
});

router.get('/forecast', protect, async (req, res) => {
  try {
    requireWeatherKey();
    const { lat, lon, city } = req.query;
    if ((!lat || !lon) && !city) return res.status(400).json({ message: 'Provide lat/lon or a city name' });

    const response = await axios.get(`${baseUrl}/forecast`, {
      params: city
        ? { q: city, appid: process.env.OPENWEATHER_API_KEY, units: 'metric' }
        : { lat, lon, appid: process.env.OPENWEATHER_API_KEY, units: 'metric' }
    });

    res.json(simplifyForecast(response.data));
  } catch (error) {
    res.status(error.status || 500).json({ message: error.status ? error.message : 'Unable to fetch forecast. Check your location or city name.', error: error.message });
  }
});

module.exports = router;
