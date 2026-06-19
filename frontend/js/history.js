const historyRows = document.getElementById('historyRows');
const modalElement = document.getElementById('estimateModal');
const estimateModal = new bootstrap.Modal(modalElement);

function searchParams() {
  const params = new URLSearchParams();
  const number = document.getElementById('searchNumber').value.trim();
  const material = document.getElementById('searchMaterial').value.trim();
  const date = document.getElementById('searchDate').value;

  if (number) params.set('estimateNumber', number);
  if (material) params.set('material', material);
  if (date) params.set('date', date);
  return params.toString();
}

async function viewEstimate(id) {
  const estimate = await api.get(`/api/estimates/${id}`);
  document.getElementById('estimateDetails').innerHTML = `
    <div class="vstack gap-2">
      <div class="d-flex justify-content-between"><span>Estimate Number</span><strong>${estimate.estimate_number}</strong></div>
      <div class="d-flex justify-content-between"><span>Date</span><strong>${formatDate(estimate.estimate_date)}</strong></div>
      <div class="d-flex justify-content-between"><span>Material</span><strong>${estimate.material_name}</strong></div>
      <div class="d-flex justify-content-between"><span>Area</span><strong>${money(estimate.calculated_area)} sqft</strong></div>
      <div class="d-flex justify-content-between"><span>Slabs Required</span><strong>${estimate.slabs_required}</strong></div>
      <div class="d-flex justify-content-between"><span>Final Rate</span><strong>Rs. ${money(estimate.final_rate)}</strong></div>
      <div class="d-flex justify-content-between"><span>GST</span><strong>Rs. ${money(estimate.gst_amount)}</strong></div>
      <div class="d-flex justify-content-between"><span>Grand Total</span><strong>Rs. ${money(estimate.grand_total)}</strong></div>
    </div>
  `;
  document.getElementById('modalPdf').href = `/api/estimates/${estimate.estimate_id || estimate.id}/pdf`;
  estimateModal.show();
}

function renderHistory(estimates) {
  historyRows.innerHTML = estimates.length
    ? estimates.map((estimate) => `
      <tr>
        <td class="fw-semibold">${estimate.estimate_number}</td>
        <td>${formatDate(estimate.estimate_date)}</td>
        <td>${estimate.material_name}</td>
        <td>${money(estimate.calculated_area)} sqft</td>
        <td>Rs. ${money(estimate.final_rate)}</td>
        <td class="fw-bold">Rs. ${money(estimate.grand_total)}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="viewEstimate(${estimate.id})">View</button>
          <a class="btn btn-sm btn-outline-secondary" href="/api/estimates/${estimate.id}/pdf">PDF</a>
        </td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" class="text-secondary text-center py-4">No estimates found</td></tr>';
}

async function loadHistory() {
  const query = searchParams();
  const estimates = await api.get(`/api/estimates${query ? `?${query}` : ''}`);
  renderHistory(estimates);
}

document.getElementById('historySearch').addEventListener('submit', async (event) => {
  event.preventDefault();
  await loadHistory();
});

requireSession().then(loadHistory).catch((err) => console.error(err));
