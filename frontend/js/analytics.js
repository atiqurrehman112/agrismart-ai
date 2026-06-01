document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  try {
    const data = await apiRequest('/analytics/summary');
    const cards = data.cards;
    document.getElementById('analyticsCards').innerHTML = [
      ['Chat count', cards.chatCount, 'bi-chat-dots'],
      ['Disease reports', cards.diseaseReportsCount, 'bi-bug'],
      ['Irrigation advice', cards.irrigationAdviceCount, 'bi-moisture'],
      ['Crop recommendations', cards.cropRecommendationCount, 'bi-flower1']
    ].map(([label, value, icon]) => metricCard(label, value, icon)).join('');

    document.getElementById('activityTable').innerHTML = data.recentActivity.map((item) => `<tr><td>${item.type}</td><td>${item.detail}</td><td>${formatDate(item.createdAt)}</td></tr>`).join('') || '<tr><td colspan="3">No recent activity yet.</td></tr>';
    new Chart(document.getElementById('activityChart'), {
      type: 'bar',
      data: {
        labels: ['Chats', 'Disease', 'Irrigation', 'Crops'],
        datasets: [{ label: 'Activity', data: [cards.chatCount, cards.diseaseReportsCount, cards.irrigationAdviceCount, cards.cropRecommendationCount], backgroundColor: ['#21c55d', '#f59e0b', '#0284c7', '#15803d'] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  } catch (error) {
    showAlert('analyticsAlert', error.message);
  }
});

function metricCard(label, value, icon) {
  return `<div class="col-md-6 col-xl-3"><div class="metric-card h-100"><div class="metric-icon mb-3"><i class="bi ${icon}"></i></div><div class="text-muted-custom small">${label}</div><h4 class="mb-0">${value}</h4></div></div>`;
}
