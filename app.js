const API_BASE = 'http://localhost:4000/api';

const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('search');
const sortSelect = document.getElementById('sort');
const orderSelect = document.getElementById('order');
const refreshBtn = document.getElementById('refresh');
const openModalBtn = document.getElementById('openModal');

const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const form = document.getElementById('studentForm');
const idInput = document.getElementById('id');
const studentNumberInput = document.getElementById('student_number');
const firstNameInput = document.getElementById('first_name');
const lastNameInput = document.getElementById('last_name');
const emailInput = document.getElementById('email');
const courseInput = document.getElementById('course');
const yearLevelInput = document.getElementById('year_level');
const formError = document.getElementById('formError');
const cancelBtn = document.getElementById('cancelBtn');

let editing = false;

async function fetchStudents() {
  const q = encodeURIComponent(searchInput.value.trim());
  const sort = sortSelect.value;
  const order = orderSelect.value;
  const url = `${API_BASE}/students?q=${q}&sort=${sort}&order=${order}`;
  const res = await fetch(url);
  const data = await res.json();
  renderTable(data);
}

function renderTable(rows) {
  tableBody.innerHTML = '';
  if (!rows.length) {
    tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#9ca3af">No students found</td></tr>`;
    return;
  }
  for (const s of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${s.id}</td>
      <td>${s.student_number}</td>
      <td>${s.first_name}</td>
      <td>${s.last_name}</td>
      <td>${s.email}</td>
      <td>${s.course}</td>
      <td>${s.year_level}</td>
      <td>
        <button class="action edit" data-id="${s.id}">Edit</button>
        <button class="action delete" data-id="${s.id}">Delete</button>
      </td>
    `;
    tableBody.appendChild(tr);
  }
}

function openModal(mode = 'add', student = null) {
  editing = mode === 'edit';
  modalTitle.textContent = editing ? 'Edit Student' : 'Add Student';
  formError.textContent = '';
  if (editing && student) {
    idInput.value = student.id;
    studentNumberInput.value = student.student_number;
    firstNameInput.value = student.first_name;
    lastNameInput.value = student.last_name;
    emailInput.value = student.email;
    courseInput.value = student.course;
    yearLevelInput.value = student.year_level;
  } else {
    idInput.value = '';
    form.reset();
  }
  modal.classList.remove('hidden');
}

function closeModal() {
  modal.classList.add('hidden');
}

async function getStudent(id) {
  const res = await fetch(`${API_BASE}/students/${id}`);
  if (!res.ok) throw new Error('Failed to fetch student');
  return res.json();
}

async function createStudent(payload) {
  const res = await fetch(`${API_BASE}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Create failed');
  return data;
}

async function updateStudent(id, payload) {
  const res = await fetch(`${API_BASE}/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Update failed');
  return data;
}

async function deleteStudent(id) {
  const res = await fetch(`${API_BASE}/students/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Delete failed');
  return data;
}

function payloadFromForm() {
  return {
    student_number: studentNumberInput.value.trim(),
    first_name: firstNameInput.value.trim(),
    last_name: lastNameInput.value.trim(),
    email: emailInput.value.trim(),
    course: courseInput.value.trim(),
    year_level: Number(yearLevelInput.value),
  };
}

function validatePayload(p) {
  if (!p.student_number || !p.first_name || !p.last_name || !p.email || !p.course || !p.year_level) {
    return 'All fields are required.';
  }
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return 'Invalid email format.';
  if (p.year_level < 1 || p.year_level > 5) return 'Year level must be between 1 and 5.';
  return null;
}

// Event bindings
searchInput.addEventListener('input', debounce(fetchStudents, 300));
sortSelect.addEventListener('change', fetchStudents);
orderSelect.addEventListener('change', fetchStudents);
refreshBtn.addEventListener('click', fetchStudents);
openModalBtn.addEventListener('click', () => openModal('add'));
cancelBtn.addEventListener('click', closeModal);

tableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.classList.contains('edit')) {
    const student = await getStudent(id);
    openModal('edit', student);
  } else if (btn.classList.contains('delete')) {
    if (confirm('Delete this student?')) {
      try {
        await deleteStudent(id);
        await fetchStudents();
      } catch (err) {
        alert(err.message);
      }
    }
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = payloadFromForm();
  const error = validatePayload(payload);
  if (error) {
    formError.textContent = error;
    return;
  }
  try {
    if (editing) {
      await updateStudent(idInput.value, payload);
    } else {
      await createStudent(payload);
    }
    closeModal();
    await fetchStudents();
  } catch (err) {
    formError.textContent = err.message;
  }
});

// Utilities
function debounce(fn, delay = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

// Initial load
fetchStudents();