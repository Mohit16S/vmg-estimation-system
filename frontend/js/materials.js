let materials = [];

function materialFormPayload() {
  return {
    material_name: document.getElementById('materialName').value.trim(),
    category: document.getElementById('category').value.trim(),
    standard_rate: Number(document.getElementById('standardRate').value),
    minimum_rate: Number(document.getElementById('minimumRate').value),
    slab_length_inches: Number(document.getElementById('slabLength').value),
    slab_width_inches: Number(document.getElementById('slabWidth').value)
  };
}

function showMaterialMessage(message, type = 'success') {
  const box = document.getElementById('materialMessage');
  box.className = `col-12 alert alert-${type}`;
  box.textContent = message;
}

function resetMaterialForm() {
  document.getElementById('materialForm').reset();
  document.getElementById('materialId').value = '';
  document.getElementById('formTitle').textContent = 'Add Material';
  document.getElementById('materialMessage').className = 'col-12 hidden';
}

function editMaterial(id) {
  const material = materials.find((item) => item.id === id);
  if (!material) return;

  document.getElementById('materialId').value = material.id;
  document.getElementById('materialName').value = material.material_name;
  document.getElementById('category').value = material.category;
  document.getElementById('standardRate').value = material.standard_rate;
  document.getElementById('minimumRate').value = material.minimum_rate;
  document.getElementById('slabLength').value = material.slab_length_inches;
  document.getElementById('slabWidth').value = material.slab_width_inches;
  document.getElementById('formTitle').textContent = 'Edit Material';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteMaterial(id) {
  if (!confirm('Delete this material?')) return;
  try {
    await api.delete(`/api/materials/${id}`);
    await loadMaterials();
  } catch (err) {
    alert(err.message);
  }
}

function renderMaterials() {
  const rows = document.getElementById('materialRows');
  rows.innerHTML = materials.length
    ? materials.map((material) => `
      <tr>
        <td class="fw-semibold">${material.material_name}</td>
        <td>${material.category}</td>
        <td>Rs. ${money(material.standard_rate)}</td>
        <td>Rs. ${money(material.minimum_rate)}</td>
        <td>${material.slab_length_inches} x ${material.slab_width_inches} in</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" onclick="editMaterial(${material.id})">Edit</button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteMaterial(${material.id})">Delete</button>
        </td>
      </tr>
    `).join('')
    : '<tr><td colspan="6" class="text-secondary text-center py-4">No materials found</td></tr>';
}

async function loadMaterials() {
  materials = await api.get('/api/materials');
  renderMaterials();
}

document.getElementById('materialForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = document.getElementById('materialId').value;

  try {
    if (id) {
      await api.put(`/api/materials/${id}`, materialFormPayload());
      showMaterialMessage('Material updated');
    } else {
      await api.post('/api/materials', materialFormPayload());
      showMaterialMessage('Material added');
    }
    resetMaterialForm();
    await loadMaterials();
  } catch (err) {
    showMaterialMessage(err.message, 'danger');
  }
});

document.getElementById('resetForm').addEventListener('click', resetMaterialForm);

requireSession().then(loadMaterials).catch((err) => console.error(err));
