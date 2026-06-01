document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const form = document.getElementById('diseaseForm');
  const image = document.getElementById('image');
  const preview = document.getElementById('preview');
  const result = document.getElementById('diseaseResult');

  image.addEventListener('change', () => {
    const file = image.files[0];
    preview.src = file ? URL.createObjectURL(file) : '';
    preview.classList.toggle('d-none', !file);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    result.innerHTML = '<div class="alert alert-info">Analyzing advisory report...</div>';
    try {
      const data = await apiRequest('/disease/analyze', { method: 'POST', body: new FormData(form) });
      result.innerHTML = `<div class="page-band"><h5>Advisory Report</h5><pre class="mb-0 text-wrap">${data.report.aiReport}</pre></div>`;
    } catch (error) {
      result.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    }
  });
});
