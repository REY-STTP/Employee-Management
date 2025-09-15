let employees = [];
let filteredEmployees = [];
let editingId = null;
let deleteId = null;
let currentSort = { field: null, direction: 'asc' };
let currentPage = 1;
const itemsPerPage = 10;
let genderChart = null;
let departmentChart = null;

function initializeApp() {
    initializeTheme();
    loadEmployees();
    loadStatistics();
    setupEventListeners();
    animateStats();
}

function setupEventListeners() {
    let searchTimeout;
    document.getElementById('searchInput').addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterEmployees(this.value);
        }, 300);
    });

    document.getElementById('employeeForm').addEventListener('submit', handleFormSubmit);
    
    document.getElementById('confirmDeleteBtn').addEventListener('click', handleDeleteEmployee);
    
    document.getElementById('importForm').addEventListener('submit', handleImportSubmit);
    
    document.addEventListener('keydown', handleGlobalKeydown);
    
    setupTableScrollListener();
}

function initializeTheme() {
    const savedTheme = localStorage.getItem('dashboard-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('dashboard-theme', newTheme);
    updateThemeIcon(newTheme);
    
    if (genderChart || departmentChart) {
        setTimeout(() => {
            loadStatistics();
        }, 100);
    }
}

function updateThemeIcon(theme) {
    const themeToggle = document.getElementById('themeToggle');
    if (theme === 'dark') {
        themeToggle.innerHTML = '☀️';
        themeToggle.title = 'Switch to Light Mode';
    } else {
        themeToggle.innerHTML = '🌙';
        themeToggle.title = 'Switch to Dark Mode';
    }
}

function animateStats() {
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(stat => {
        stat.style.opacity = '0';
        stat.style.transform = 'translateY(20px)';
    });
}

function animateNumber(element, target, duration = 1000) {
    let start = 0;
    
    if (typeof target === 'string') {
        element.style.opacity = '1';
        element.style.transform = 'translateY(0)';
        element.textContent = target;
        return;
    }
    
    const increment = target / (duration / 16);
    
    function animate() {
        start += increment;
        if (start >= target) {
            element.textContent = Math.round(target).toLocaleString('id-ID');
        } else {
            element.textContent = Math.round(start).toLocaleString('id-ID');
            requestAnimationFrame(animate);
        }
    }
    
    element.style.opacity = '1';
    element.style.transform = 'translateY(0)';
    animate();
}

function limitYear(input) {
    let value = input.value;
    if (value.length >= 4) {
        const parts = value.split("-");
        if (parts[0] && parts[0].length > 4) {
            parts[0] = parts[0].slice(0, 4);
            input.value = parts.join("-");
        }
    }
}

function generateDistinctColors(count) {
    const colors = [];
    const step = 360 / count;

    for (let i = 0; i < count; i++) {
        const hue = Math.floor(i * step); 
        colors.push(`hsla(${hue}, 70%, 60%, 0.7)`);
    }

    return colors;
}


async function loadEmployees() {
    try {
        showLoadingState();
        const response = await fetch('/api/employees');
        const data = await response.json();
        
        if (data.success) {
            employees = data.data;
            filteredEmployees = [...employees];
            currentPage = 1;
            displayEmployees();
            clearMessage();
        } else {
            showMessage('Error loading employee data', 'error');
        }
    } catch (error) {
        showMessage('Error: Unable to connect to server', 'error');
        console.error('Error:', error);
    }
}

function initializeGenderChart(genderData) {
    const ctx = document.getElementById('genderChart').getContext('2d');
    
    genderChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Laki-laki', 'Perempuan'],
            datasets: [{
                data: [
                    genderData?.manEmployees || 0, 
                    genderData?.womanEmployees || 0
                ],
                backgroundColor: [
                    'rgba(54, 162, 235, 0.8)',
                    'rgba(255, 99, 132, 0.8)'
                ],
                borderColor: [
                    'rgba(54, 162, 235, 1)',
                    'rgba(255, 99, 132, 1)'
                ],
                borderWidth: 2,
                hoverBorderWidth: 4,
                hoverBackgroundColor: [
                    'rgba(54, 162, 235, 0.9)',
                    'rgba(255, 99, 132, 0.9)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        font: {
                            size: 14,
                            weight: 'bold'
                        },
                        generateLabels: function(chart) {
                            const data = chart.data;
                            if (data.labels.length && data.datasets.length) {
                                return data.labels.map((label, i) => {
                                    const dataset = data.datasets[0];
                                    const value = dataset.data[i];
                                    const total = dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
                                    
                                    return {
                                        text: `${label}: ${value} (${percentage}%)`,
                                        fillStyle: dataset.backgroundColor[i],
                                        strokeStyle: dataset.borderColor[i],
                                        lineWidth: dataset.borderWidth,
                                        hidden: false,
                                        index: i
                                    };
                                });
                            }
                            return [];
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
                            return `${label}: ${value} karyawan (${percentage}%)`;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    displayColors: true
                }
            },
            animation: {
                animateRotate: true,
                animateScale: true,
                duration: 1500,
                easing: 'easeOutCubic'
            }
        }
    });
}

function initializeDepartmentChart(departmentData) {
    const ctx = document.getElementById('departmentChart').getContext('2d');

    const labels = Object.keys(departmentData);
    const values = Object.values(departmentData);

    const backgroundColors = generateDistinctColors(labels.length);
    const borderColors = backgroundColors.map(c => 
        c.replace("60%", "40%").replace("0.7", "1")
    );

    departmentChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Jumlah Karyawan',
                data: values,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: 'Employee Count' } },
                x: { title: { display: true, text: 'Department' } }
            },
            animation: { duration: 1500, easing: 'easeOutQuart' }
        }
    });
}

function updateGenderChart(genderData) {
    if (genderChart) {
        genderChart.data.datasets[0].data = [
            genderData.manEmployees || 0, 
            genderData.womanEmployees || 0
        ];
        genderChart.update('active');
    } else {
        initializeGenderChart(genderData);
    }
}

function updateDepartmentChart(departmentData) {
    if (departmentChart) {
        departmentChart.data.labels = Object.keys(departmentData);
        departmentChart.data.datasets[0].data = Object.values(departmentData);
        departmentChart.update('active');
    } else {
        initializeDepartmentChart(departmentData);
    }
}

async function loadStatistics() {
    try {
        const response = await fetch('/api/statistics');
        const data = await response.json();

        if (data.success) {
            const stats = data.data;

            setTimeout(() => animateNumber(document.getElementById('totalEmployees'), stats.totalEmployees || 0), 100);
            setTimeout(() => updateGenderChart(stats.genders), 500);
            setTimeout(() => updateDepartmentChart(stats.departments), 500);
        }
        
    } catch (error) {
        console.error('Error loading statistics data:', error);
        document.getElementById('totalEmployees').textContent = '0';
        updateGenderChart({ manEmployees: 0, womanEmployees: 0 });
        updateDepartmentChart({});
    }
}

function showLoadingState() {
    const tbody = document.getElementById('employeeTable');
    tbody.innerHTML = '<tr><td colspan="10" class="loading">Loading data...</td></tr>';
}

function sortTable(field) {
    if (currentSort.field === field) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.field = field;
        currentSort.direction = 'asc';
    }

    filteredEmployees.sort((a, b) => {
        let valueA = a[field];
        let valueB = b[field];

        if (field === 'id') {
            valueA = parseInt(valueA);
            valueB = parseInt(valueB);
        } else {
            valueA = String(valueA).toLowerCase();
            valueB = String(valueB).toLowerCase();
        }

        if (currentSort.direction === 'asc') {
            return valueA > valueB ? 1 : -1;
        } else {
            return valueA < valueB ? 1 : -1;
        }
    });

    currentPage = 1;
    displayEmployees();
    updateSortIndicators(field);
}

function updateSortIndicators(activeField) {
    document.querySelectorAll('th').forEach(th => {
        if (th.onclick) {
            const fieldName = th.onclick.toString().match(/'([^']+)'/)[1];
            if (fieldName === activeField) {
                th.innerHTML = th.innerHTML.split(' ')[0] + ' ' + (currentSort.direction === 'asc' ? '↑' : '↓');
            } else {
                th.innerHTML = th.innerHTML.split(' ')[0] + ' ⇅';
            }
        }
    });
}

function capitalizeWords(str) {
    if (!str) return "";
    return str
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
}

function displayEmployees() {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageEmployees = filteredEmployees.slice(startIndex, endIndex);
    
    const tbody = document.getElementById('employeeTable');
    
    if (pageEmployees.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 40px;">📭 No employee data</td></tr>';
        updatePaginationInfo();
        return;
    }

    tbody.innerHTML = pageEmployees.map((emp, index) => {
        return `
        <tr style="animation: fadeInUp 0.3s ease ${index * 0.1}s both;">
            <td>${emp.id}</td>
            <td>${emp.nik}</td>
            <td style="font-weight: 600;">${capitalizeWords(emp.nama)}</td>
            <td>${capitalizeWords(emp.posisi)}</td>
            <td>${capitalizeWords(emp.departemen)}</td>
            <td>${capitalizeWords(emp.status)}</td>
            <td>${emp.jenisKelamin || '-'}</td>
            <td>${
                (() => {
                    const d = new Date(emp.tanggalMasuk);
                    const day = String(d.getDate()).padStart(2, '0');
                    const month = String(d.getMonth() + 1).padStart(2, '0');
                    const year = d.getFullYear();
                    return `${day}-${month}-${year}`;
                })()
            }</td>
            <td>${capitalizeWords(emp.alamat)}</td>
            <td class="action-buttons">
                <button class="btn btn-small" onclick="editEmployee(${emp.id})" title="Edit Karyawan">✏️ Edit</button>
                <button class="btn btn-danger btn-small" onclick="openDeleteModal(${emp.id})" title="Hapus Karyawan">🗑️ Delete</button>
            </td>
        </tr>
        `;
    }).join('');

    updatePaginationInfo();
}

function updatePaginationInfo() {
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    document.getElementById('pageInfo').textContent = `Page ${currentPage} of ${totalPages}`;
    
    document.getElementById('prevBtn').disabled = currentPage === 1;
    document.getElementById('nextBtn').disabled = currentPage === totalPages || totalPages === 0;
}

function previousPage() {
    if (currentPage > 1) {
        currentPage--;
        displayEmployees();
    }
}

function nextPage() {
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        displayEmployees();
    }
}

function filterEmployees(searchTerm) {
    if (!searchTerm) {
        filteredEmployees = [...employees];
        currentPage = 1;
        displayEmployees();
        return;
    }

    const term = searchTerm.toLowerCase();
    filteredEmployees = employees.filter(emp => 
        (emp.nik && emp.nik.toString().toLowerCase().includes(term)) ||
        emp.nama.toLowerCase().includes(term) ||
        emp.posisi.toLowerCase().includes(term) ||
        emp.departemen.toLowerCase().includes(term) ||
        emp.status.toLowerCase().includes(term) ||
        (emp.jenisKelamin && emp.jenisKelamin.toLowerCase().includes(term)) ||
        (emp.alamat && emp.alamat.toLowerCase().includes(term))
    );

    currentPage = 1;
    displayEmployees();
}

function openModal(employee = null) {
    const modal = document.getElementById('employeeModal');
    const form = document.getElementById('employeeForm');
    const title = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('submitBtn');

    if (employee) {
        title.textContent = '✏️ Edit Employees';
        submitBtn.innerHTML = '💾 Update';
        editingId = employee.id;
        
        Object.keys(employee).forEach(key => {
            const field = document.getElementById(key);
            if (field) {
                if (key) {
                    field.value = employee[key] || '';
                }
            }
        });
    } else {
        title.textContent = '➕ Add New Employees';
        submitBtn.innerHTML = '💾 Save';
        editingId = null;
        form.reset();
    }

    modal.style.display = 'block';
    setTimeout(() => {
        form.querySelector('input').focus();
    }, 100);
}

function closeModal() {
    const modal = document.getElementById('employeeModal');
    modal.style.display = 'none';
    editingId = null;
}

function editEmployee(id) {
    const employee = employees.find(emp => emp.id === id);
    if (employee) {
        openModal(employee);
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(this);
    const employeeData = {};
    
    for (let [key, value] of formData) {
        if (key) {
            employeeData[key] = value;
        }
    }

    if (!validateEmployeeForm(employeeData)) {
        return;
    }

    try {
        const submitBtn = document.getElementById('submitBtn');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '⏳ Saving...';
        submitBtn.disabled = true;

        const url = editingId ? `/api/employees/${editingId}` : '/api/employees';
        const method = editingId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(employeeData)
        });

        const data = await response.json();

        if (data.success) {
            const action = editingId ? 'updated' : 'added';
            showMessage(`✅ Employee ${action} successfully`, 'success');
            closeModal();
            loadEmployees();
            loadStatistics();
        } else {
            showMessage(data.message || `Error ${editingId ? 'updating' : 'adding'} employee`, 'error');
        }

        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;

    } catch (error) {
        showMessage('Error: Unable to connect to server', 'error');
        console.error('Error:', error);
        
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.innerHTML = editingId ? '💾 Update' : '💾 Save';
        submitBtn.disabled = false;
    }
}

function validateEmployeeForm(data) {
    if (!data.nama.trim()) {
        showMessage('Employee name cannot be empty', 'error');
        return false;
    }

    if (!data.nik.trim()) {
        showMessage('NIK cannot be empty', 'error');
        return false;
    }

    if (!/^\d{16}$/.test(data.nik)) {
        showMessage('NIK must be exactly 16 digits', 'error');
        return false;
    }

    if (!data.posisi.trim()) {
        showMessage('Position cannot be empty', 'error');
        return false;
    }

    if (!data.departemen) {
        showMessage('Department must be selected', 'error');
        return false;
    }
    
    return true;
}

function openDeleteModal(id) {
    const employee = employees.find(emp => emp.id === id);
    deleteId = id;

    const msg = `
        <div style="line-height:1.6; font-size:14px; color:#444;">
            <p>⚠️ Are you sure you want to delete this employee?</p>
            <div style="margin:12px 0; padding:12px; border-radius:10px; background:rgba(255, 230, 230, 0.8); border:1px solid #f5c2c7;">
                <p><strong>👤 Name:</strong> ${employee.nama}</p>
                <p><strong>🆔 NIK:</strong> ${employee.nik}</p>
                <p><strong>💼 Position:</strong> ${employee.posisi}</p>
                <p><strong>🏛️ Department:</strong> ${employee.departemen}</p>
            </div>
            <p style="color:#c0392b; font-weight:600;">❗ This action cannot be undone!</p>
        </div>
    `;

    document.getElementById('deleteMessage').innerHTML = msg;
    document.getElementById('deleteModal').style.display = 'block';
}


function closeDeleteModal() {
    deleteId = null;
    document.getElementById('deleteModal').style.display = 'none';
}

async function handleDeleteEmployee() {
    if (!deleteId) return;

    try {
        showMessage('Deleting employees...', 'loading');

        const response = await fetch(`/api/employees/${deleteId}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            showMessage('✅ Employee successfully deleted', 'success');
            loadEmployees();
            loadStatistics();
        } else {
            showMessage(data.message || 'Error deleting employee', 'error');
        }
    } catch (error) {
        showMessage('Error: Unable to connect to server', 'error');
        console.error('Error:', error);
    } finally {
        closeDeleteModal();
    }
}

function openImportModal() {
    document.getElementById('importModal').style.display = 'block';
}

function closeImportModal() {
    document.getElementById('importModal').style.display = 'none';
    document.getElementById('importForm').reset();
}

async function handleImportSubmit(e) {
    e.preventDefault();

    const fileInput = document.getElementById('excelFile');
    const file = fileInput.files[0];

    if (!file) {
        showMessage('📂 Select the file first', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        showMessage('⏳ Importing data...', 'loading');
        
        const response = await fetch('/api/import', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(`✅ ${data.message}`, 'success');
            closeImportModal();
            loadEmployees();
            loadStatistics();
        } else {
            showMessage(data.message || '❌ Error importing file', 'error');
        }
    } catch (error) {
        showMessage('❌ Error: Unable to connect to server', 'error');
        console.error('Error:', error);
    }
}

async function exportToExcel() {
    try {
        showMessage('⏳ Preparing Excel files...', 'loading');
        
        const response = await fetch('/api/export');

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `data-karyawan-${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            showMessage('✅ Data exported successfully', 'success');
        } else {
            showMessage('❌ Error exporting data', 'error');
        }
    } catch (error) {
        showMessage('❌ Error: Unable to connect to server', 'error');
        console.error('Error:', error);
    }
}

function showMessage(message, type) {
    const messageArea = document.getElementById('messageArea');
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    
    let icon = '';
    switch(type) {
        case 'success': icon = '✅ '; break;
        case 'error': icon = '❌ '; break;
        case 'loading': icon = '⏳ '; break;
        default: icon = 'ℹ️ '; break;
    }
    
    messageDiv.innerHTML = icon + message;
    messageArea.innerHTML = '';
    messageArea.appendChild(messageDiv);
    
    if (type !== 'loading') {
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.style.opacity = '0';
                messageDiv.style.transform = 'translateY(-20px)';
                setTimeout(() => clearMessage(), 300);
            }
        }, 5000);
    }
}

function clearMessage() {
    document.getElementById('messageArea').innerHTML = '';
}

function handleGlobalKeydown(e) {
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        openModal();
    }
    
    if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        document.getElementById('searchInput').focus();
    }
    
    if (e.key === 'Escape') {
        closeModal();
        closeImportModal();
    }
}

function setupTableScrollListener() {
    const tableWrapper = document.querySelector('.table-wrapper');
    if (tableWrapper) {
        tableWrapper.style.overflowX = 'auto';
        tableWrapper.style.overflowY = 'visible';
        
        let scrollTimeout;
        tableWrapper.addEventListener('scroll', function() {
            this.classList.add('scrolling');
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                this.classList.remove('scrolling');
            }, 150);
        });
    }
}

window.onclick = function(event) {
    const modal = document.getElementById('employeeModal');
    const deleteModal = document.getElementById('deleteModal');
    const importModal = document.getElementById('importModal');
    
    if (event.target === modal) {
        closeModal();
    }
    if (event.target === deleteModal) {
        closeDeleteModal();
    }
    if (event.target === importModal) {
        closeImportModal();
    }
}

document.addEventListener('DOMContentLoaded', initializeApp);