let materials = [];
let selectedMaterial = null;
let currentTotals = {};

const fields = {
  materialSelect: document.getElementById('materialSelect'),
  standardRateView: document.getElementById('standardRateView'),
  minimumRateView: document.getElementById('minimumRateView'),
  slabLengthView: document.getElementById('slabLengthView'),
  slabWidthView: document.getElementById('slabWidthView'),
  directFields: document.getElementById('directFields'),
  dimensionFields: document.getElementById('dimensionFields'),
  runningFields: document.getElementById('runningFields'),
  directAreaInput: document.getElementById('directAreaInput'),
  lengthInput: document.getElementById('lengthInput'),
  widthInput: document.getElementById('widthInput'),
  quantityInput: document.getElementById('quantityInput'),
  runningFeetInput: document.getElementById('runningFeetInput'),
  runningWidthInput: document.getElementById('runningWidthInput'),
  finalRate: document.getElementById('finalRate'),
  transportCharge: document.getElementById('transportCharge'),
  loadingCharge: document.getElementById('loadingCharge'),
  unloadingCharge: document.getElementById('unloadingCharge'),
  rateWarning: document.getElementById('rateWarning'),
  areaView: document.getElementById('areaView'),
  slabAreaView: document.getElementById('slabAreaView'),
  slabsRequiredView: document.getElementById('slabsRequiredView'),
  amountView: document.getElementById('amountView'),
  subtotalView: document.getElementById('subtotalView'),
  gstView: document.getElementById('gstView'),
  chargesView: document.getElementById('chargesView'),
  grandTotalView: document.getElementById('grandTotalView'),
  estimateMessage: document.getElementById('estimateMessage'),
  saveEstimate: document.getElementById('saveEstimate'),
  downloadPdf: document.getElementById('downloadPdf')
};

function numberValue(element) {
  return Number(element.value || 0);
}

function calcType() {
  return document.querySelector('input[name="calcType"]:checked').value;
}

function selectedItemPayload() {
  return {
    material_id: Number(fields.materialSelect.value),
    calculation_type: calcType(),
    direct_area: numberValue(fields.directAreaInput),
    length_inches: numberValue(fields.lengthInput),
    width_inches: numberValue(fields.widthInput),
    quantity: numberValue(fields.quantityInput),
    running_feet: numberValue(fields.runningFeetInput),
    running_width_feet: numberValue(fields.runningWidthInput),
    final_rate: numberValue(fields.finalRate)
  };
}

function calculateArea() {
  const type = calcType();
  if (type === 'direct_area') return numberValue(fields.directAreaInput);
  if (type === 'dimensions') {
    return (numberValue(fields.lengthInput) * numberValue(fields.widthInput) * numberValue(fields.quantityInput)) / 144;
  }
  return numberValue(fields.runningFeetInput) * numberValue(fields.runningWidthInput);
}

function renderMaterialDetails() {
  selectedMaterial = materials.find((material) => material.id === Number(fields.materialSelect.value));

  if (!selectedMaterial) return;

  fields.standardRateView.textContent = money(selectedMaterial.standard_rate);
  fields.minimumRateView.textContent = money(selectedMaterial.minimum_rate);
  fields.slabLengthView.textContent = selectedMaterial.slab_length_inches;
  fields.slabWidthView.textContent = selectedMaterial.slab_width_inches;
  fields.finalRate.value = selectedMaterial.standard_rate;
  calculate();
}

function renderCalculationFields() {
  const type = calcType();
  fields.directFields.classList.toggle('hidden', type !== 'direct_area');
  fields.dimensionFields.classList.toggle('hidden', type !== 'dimensions');
  fields.runningFields.classList.toggle('hidden', type !== 'running_feet');
  calculate();
}

function calculate() {
  if (!selectedMaterial) return;

  const area = Math.round((calculateArea() + Number.EPSILON) * 100) / 100;
  const slabArea = Math.round((((selectedMaterial.slab_length_inches * selectedMaterial.slab_width_inches) / 144) + Number.EPSILON) * 100) / 100;
  const slabsRequired = area > 0 && slabArea > 0 ? Math.ceil(area / slabArea) : 0;
  const finalRate = numberValue(fields.finalRate);
  const amount = area * finalRate;
  const gst = amount * 0.18;
  const charges = numberValue(fields.transportCharge) + numberValue(fields.loadingCharge) + numberValue(fields.unloadingCharge);
  const grandTotal = amount + gst + charges;

  currentTotals = { area, slabArea, slabsRequired, amount, gst, charges, grandTotal };

  fields.areaView.textContent = money(area);
  fields.slabAreaView.textContent = money(slabArea);
  fields.slabsRequiredView.textContent = slabsRequired;
  fields.amountView.textContent = money(amount);
  fields.subtotalView.textContent = money(amount);
  fields.gstView.textContent = money(gst);
  fields.chargesView.textContent = money(charges);
  fields.grandTotalView.textContent = money(grandTotal);
  fields.rateWarning.classList.toggle('hidden', finalRate >= Number(selectedMaterial.minimum_rate) || finalRate === 0);
}

function showEstimateMessage(message, type = 'success') {
  fields.estimateMessage.className = `alert alert-${type} mt-3`;
  fields.estimateMessage.textContent = message;
}

function validateEstimate() {
  if (!selectedMaterial) return 'Select a material';
  if (currentTotals.area <= 0) return 'Area must be greater than zero';
  if (numberValue(fields.finalRate) <= 0) return 'Final rate must be greater than zero';
  return null;
}

async function saveEstimate() {
  const error = validateEstimate();
  if (error) {
    showEstimateMessage(error, 'danger');
    return;
  }

  fields.saveEstimate.disabled = true;
  fields.saveEstimate.textContent = 'Generating...';

  try {
    const estimate = await api.post('/api/estimates', {
      item: selectedItemPayload(),
      transport_charge: numberValue(fields.transportCharge),
      loading_charge: numberValue(fields.loadingCharge),
      unloading_charge: numberValue(fields.unloadingCharge)
    });

    showEstimateMessage(`Estimate ${estimate.estimate_number} generated`);
    fields.downloadPdf.href = `/api/estimates/${estimate.estimate_id || estimate.id}/pdf`;
    fields.downloadPdf.classList.remove('hidden');
  } catch (err) {
    showEstimateMessage(err.message, 'danger');
  } finally {
    fields.saveEstimate.disabled = false;
    fields.saveEstimate.textContent = 'Generate Estimate';
  }
}

async function loadMaterials() {
  materials = await api.get('/api/materials');
  fields.materialSelect.innerHTML = materials.length
    ? materials.map((material) => `<option value="${material.id}">${material.material_name} - ${material.category}</option>`).join('')
    : '<option value="">No materials available</option>';
  renderMaterialDetails();
}

fields.materialSelect.addEventListener('change', renderMaterialDetails);
document.querySelectorAll('input[name="calcType"]').forEach((radio) => radio.addEventListener('change', renderCalculationFields));
document.querySelectorAll('.calc-input').forEach((input) => input.addEventListener('input', calculate));
fields.saveEstimate.addEventListener('click', saveEstimate);

requireSession().then(loadMaterials).catch((err) => console.error(err));
