document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const lat = localStorage.getItem('lat');
  const lon = localStorage.getItem('lon');
  const city = localStorage.getItem('weatherCity');
  const area = document.getElementById('forecastArea');

  if ((!lat || !lon) && !city) {
    area.innerHTML = '<div class="alert alert-warning">Open the dashboard first and allow location, or enter a city manually.</div>';
    return;
  }

  try {
    const query = city ? `city=${encodeURIComponent(city)}` : `lat=${lat}&lon=${lon}`;
    const forecast = await apiRequest(`/weather/forecast?${query}`);
    const daily = forecast.list.filter((_, index) => index % 8 === 0).slice(0, 5);
    area.innerHTML = daily.map((item) => `
      <div class="col-md-6 col-xl"><div class="forecast-card h-100">
        <div class="small text-muted-custom">${formatDate(item.dateTime)}</div>
        <h5 class="text-capitalize">${item.condition}</h5>
        <p class="mb-1">${item.temperature} C</p>
        <p class="mb-1">Humidity ${item.humidity}%</p>
        <p class="mb-0">Rain chance ${Math.round(item.pop * 100)}%</p>
      </div></div>
    `).join('');

    const labels = forecast.list.slice(0, 16).map((x) => x.dateTime.slice(5, 16));
    drawForecastLine('forecastTempChart', labels, forecast.list.slice(0, 16).map((x) => x.temperature), 'Temperature C');
    drawForecastLine('forecastHumidityChart', labels, forecast.list.slice(0, 16).map((x) => x.humidity), 'Humidity %');
    document.getElementById('alerts').innerHTML = buildAlerts(forecast.list).map((x) => `<div class="alert alert-${x.type}">${x.text}</div>`).join('');
  } catch (error) {
    area.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
  }
});

function buildAlerts(list) {
  const alerts = [];
  if (list.some((x) => x.temperature > 35)) alerts.push({ type: 'warning', text: 'High temperature warning: check soil moisture and protect young plants.' });
  if (list.some((x) => x.humidity > 80)) alerts.push({ type: 'info', text: 'High humidity disease risk: improve airflow and inspect leaves.' });
  if (list.some((x) => x.pop > .5 || x.rain > 0)) alerts.push({ type: 'primary', text: 'Rain warning: delay fertilizer spray and irrigation if rain arrives.' });
  if (list.some((x) => x.windSpeed > 10)) alerts.push({ type: 'danger', text: 'Strong wind warning: avoid spraying and support weak plants.' });
  return alerts.length ? alerts : [{ type: 'success', text: 'No major farming weather alerts in the forecast.' }];
}

function drawForecastLine(id, labels, data, label) {
  new Chart(document.getElementById(id), {
    type: 'line',
    data: { labels, datasets: [{ label, data, borderColor: label.includes('Temp') ? '#f59e0b' : '#0284c7', tension: .35 }] },
    options: { responsive: true, maintainAspectRatio: false }
  });
}
