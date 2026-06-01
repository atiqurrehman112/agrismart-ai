document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const form = document.getElementById('cropForm');
  const result = document.getElementById('cropResult');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(form).entries());
    try {
      const data = await apiRequest('/crops/recommend', { method: 'POST', body: JSON.stringify(body) });
      const cards = data.result.recommendations.map((item) => `<div class="col-md-6 col-xl-4"><div class="feature-card h-100 crop-card">
        <div class="d-flex justify-content-between gap-2 align-items-start">
          <h5>${item.crop}</h5>
          <span class="badge text-bg-${riskClass(item.riskLevel)}">${item.riskLevel || 'Medium'} risk</span>
        </div>
        <p class="text-muted-custom">${item.reason}</p>
        <div class="crop-meta">
          <span><i class="bi bi-droplet"></i>${item.waterNeed || 'Medium'} water</span>
          <span><i class="bi bi-calendar3"></i>${item.season || body.season}</span>
          <span><i class="bi bi-tools"></i>${item.careDifficulty || 'Medium'} care</span>
        </div>
      </div></div>`).join('');
      result.innerHTML = `<div class="row g-3">${cards}</div><div class="page-band mt-3"><h5>Smart Explanation</h5><p class="mb-0">${data.result.aiExplanation}</p></div>`;
    } catch (error) {
      result.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
  });
});

function riskClass(risk) {
  if (risk === 'High') return 'danger';
  if (risk === 'Low') return 'success';
  return 'warning';
}
