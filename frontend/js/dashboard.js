document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const status = document.getElementById('locationStatus');
  const cards = document.getElementById('weatherCards');
  const manualForm = document.getElementById('manualWeatherForm');
  const manualCity = document.getElementById('manualCity');

  manualForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const city = manualCity.value.trim();
    if (!city) return;
    localStorage.setItem('weatherCity', city);
    localStorage.removeItem('lat');
    localStorage.removeItem('lon');
    await loadWeather({ city });
  });

  if (!navigator.geolocation) {
    showManualFallback('Geolocation is not supported by this browser. Enter your city to load weather.');
    return;
  }

  navigator.geolocation.getCurrentPosition(loadWeather, () => {
    showManualFallback('Location permission was denied. Enter your city to load weather manually.');
  });

  async function loadWeather(positionOrCity) {
    const coords = positionOrCity.coords;
    const city = positionOrCity.city;
    const query = city ? `city=${encodeURIComponent(city)}` : `lat=${coords.latitude}&lon=${coords.longitude}`;
    if (coords) {
      localStorage.setItem('lat', coords.latitude);
      localStorage.setItem('lon', coords.longitude);
      localStorage.removeItem('weatherCity');
    }
    status.textContent = 'Loading local weather...';

    try {
      const [current, forecast] = await Promise.all([
        apiRequest(`/weather/current?${query}`),
        apiRequest(`/weather/forecast?${query}`)
      ]);
      status.textContent = `Weather for ${current.city}`;
      cards.innerHTML = [
        ['Temperature', `${current.temperature} C`, 'bi-thermometer-half'],
        ['Humidity', `${current.humidity}%`, 'bi-droplet'],
        ['Wind', `${current.windSpeed} m/s`, 'bi-wind'],
        ['Feels like', `${current.feelsLike} C`, 'bi-brightness-high'],
        ['Condition', current.condition, 'bi-cloud-sun'],
        ['Rain', `${current.rain || 0} mm`, 'bi-cloud-rain']
      ].map(([label, value, icon]) => metricCard(label, value, icon)).join('');

      drawLine('tempChart', forecast.list.slice(0, 8).map((x) => x.dateTime.slice(11, 16)), forecast.list.slice(0, 8).map((x) => x.temperature), 'Temperature C');
      drawLine('humidityChart', forecast.list.slice(0, 8).map((x) => x.dateTime.slice(11, 16)), forecast.list.slice(0, 8).map((x) => x.humidity), 'Humidity %');
    } catch (error) {
      showManualFallback(error.message);
    }
  }

  function showManualFallback(message) {
    status.textContent = message;
    manualForm.classList.remove('d-none');
  }
});

function metricCard(label, value, icon) {
  return `<div class="col-md-4 col-xl-2"><div class="metric-card h-100"><div class="metric-icon mb-3"><i class="bi ${icon}"></i></div><div class="text-muted-custom small">${label}</div><h5 class="mb-0">${value}</h5></div></div>`;
}

function drawLine(id, labels, data, label) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  new Chart(canvas, {
    type: 'line',
    data: { labels, datasets: [{ label, data, borderColor: '#21c55d', backgroundColor: 'rgba(33,197,93,.16)', fill: true, tension: .35 }] },
    options: { responsive: true, maintainAspectRatio: false }
  });
}
