async function loadDashboard() {
  await requireSession();
  const data = await api.get('/api/dashboard/summary');
  document.getElementById('todayCount').textContent = data.totalEstimatesToday;

  const rows = document.getElementById('recentEstimates');
  rows.innerHTML = data.recentEstimates.length
    ? data.recentEstimates.map((estimate) => `
      <tr>
        <td class="fw-semibold">${estimate.estimate_number}</td>
        <td>${formatDate(estimate.estimate_date)}</td>
        <td>${estimate.material_name}</td>
        <td class="text-end fw-bold">Rs. ${money(estimate.grand_total)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="4" class="text-secondary text-center py-4">No estimates yet</td></tr>';
}

loadDashboard().catch((err) => console.error(err));
