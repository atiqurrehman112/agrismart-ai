document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const form = document.getElementById('irrigationForm');
  const result = document.getElementById('irrigationResult');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(form).entries());
    body.weather = {
      temperature: Number(document.getElementById('temperature').value || 0),
      humidity: Number(document.getElementById('humidity').value || 0),
      pop: Number(document.getElementById('rainChance').value || 0) / 100
    };
    try {
      const data = await apiRequest('/irrigation/advice', { method: 'POST', body: JSON.stringify(body) });
      const { ruleAdvice, aiExplanation } = data.advice;
      result.innerHTML = `<div class="page-band">
        <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h5 class="mb-0">${ruleAdvice.action}</h5>
          <span class="badge text-bg-${severityClass(ruleAdvice.severity)}">${ruleAdvice.severity} severity</span>
        </div>
        <p><strong>Best time:</strong> ${ruleAdvice.bestTime}</p>
        <p><strong>Reason:</strong> ${ruleAdvice.reason}</p>
        <p><strong>Water-saving tip:</strong> ${ruleAdvice.waterSavingTip}</p>
        <hr>
        <p class="mb-0">${aiExplanation}</p>
      </div>`;
    } catch (error) {
      result.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
  });
});

function severityClass(severity) {
  if (severity === 'High') return 'danger';
  if (severity === 'Medium') return 'warning';
  return 'success';
}
