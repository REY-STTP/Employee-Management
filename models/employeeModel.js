const XLSX = require("xlsx");
const path = require("path");

let employees = [];
let nextId = 1;

let activeFile = path.join(__dirname, "../database.xlsx");

const headers = [
  "NIK", "Name", "Position", "Department", "Status",
  "Sex", "Start Date", "Address"
];

function saveEmployeesToFile() {
  try {
    const data = employees.map(emp => ({
      "NIK": emp.nik ? String(emp.nik).replace(/\D/g, "") : "",
      "Name": emp.nama || "",
      "Position": emp.posisi || "",
      "Department": emp.departemen || "",
      "Status": emp.status || "",
      "Sex": emp.jenisKelamin || "",
      "Start Date": emp.tanggalMasuk
        ? new Date(emp.tanggalMasuk).toISOString().split("T")[0]
        : "",
      "Address": emp.alamat || ""
    }));

    const worksheet = XLSX.utils.aoa_to_sheet([]);

    XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: "A1" });
    XLSX.utils.sheet_add_json(worksheet, data, { 
      origin: "A2", 
      skipHeader: true 
    });

    const range = XLSX.utils.decode_range(worksheet['!ref']);

    for (let C = range.s.c; C <= range.e.c; ++C) {
      const headerAddress = XLSX.utils.encode_cell({ r: 0, c: C });
      
      if (!worksheet[headerAddress]) {
        worksheet[headerAddress] = { v: headers[C], t: 's' };
      }

      worksheet[headerAddress].s = {
        fill: {
          patternType: "solid",
          fgColor: { rgb: "FF4472C4" }
        },
        font: {
          bold: true,
          color: { rgb: "FFFFFFFF" },
          sz: 12,
          name: "Arial"
        },
        alignment: {
          horizontal: "center",
          vertical: "center",
          wrapText: false
        },
        border: {
          top: { style: "thin", color: { rgb: "FF000000" } },
          bottom: { style: "thin", color: { rgb: "FF000000" } },
          left: { style: "thin", color: { rgb: "FF000000" } },
          right: { style: "thin", color: { rgb: "FF000000" } }
        }
      };
    }

    for (let R = 1; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        
        if (!worksheet[cellAddress]) {
          worksheet[cellAddress] = { v: "", t: 's' };
        }

        worksheet[cellAddress].s = {
          font: {
            sz: 10,
            name: "Arial"
          },
          alignment: {
            vertical: "center",
            wrapText: true
          },
          border: {
            top: { style: "thin", color: { rgb: "FF000000" } },
            bottom: { style: "thin", color: { rgb: "FF000000" } },
            left: { style: "thin", color: { rgb: "FF000000" } },
            right: { style: "thin", color: { rgb: "FF000000" } }
          }
        };
      }
    }

    const colWidths = [];

    for (let C = range.s.c; C <= range.e.c; ++C) {
      let maxLength = headers[C] ? headers[C].length : 10;
      
      for (let R = range.s.r; R <= range.e.r; ++R) {
        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        if (worksheet[cellAddress] && worksheet[cellAddress].v) {
          const cellLength = String(worksheet[cellAddress].v).length;
          if (cellLength > maxLength) {
            maxLength = cellLength;
          }
        }
      }
      
      colWidths.push({ wch: Math.min(Math.max(maxLength + 2, 12), 50) });
    }

    worksheet['!cols'] = colWidths;

    const rowHeights = [];
    rowHeights[0] = { hpt: 25 };
    for (let R = 1; R <= range.e.r; ++R) {
      rowHeights[R] = { hpt: 18 };
    }
    worksheet['!rows'] = rowHeights;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Karyawan");

    XLSX.writeFileXLSX(workbook, activeFile);
    console.log(`✅ Data saved to ${path.basename(activeFile)}`);
    
  } catch (err) {
    console.error("❌ Failed to save to Excel:", err.message);
  }
}

function loadEmployeesFromFile() {
  try {
    const workbook = XLSX.readFile(activeFile);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    employees = jsonData.map(row => ({
      id: nextId++,
      nik: row["NIK"] ? String(row["NIK"]).replace(/\D/g, "") : "",
      nama: row["Name"] || "",
      posisi: row["Position"] || "",
      departemen: row["Department"] || "",
      status: row["Status"] || "Aktif",
      jenisKelamin: row["Sex"] || "",
      tanggalMasuk: row["Start Date"]
        ? new Date(row["Start Date"]).toISOString().split("T")[0]
        : "",
      alamat: row["Address"] || ""
    }));

    console.log(`✅ Loaded ${employees.length} employees from ${path.basename(activeFile)}`);
  } catch (err) {
    console.error("❌ Failed to read Excel file:", err.message);
  }
}

function setActiveFiles(filePath) {
  activeFile = filePath;
  nextId = 1;
  loadEmployeesFromFile();
}

function exportFiles(exportPath) {
  const prevFile = activeFile;
  activeFile = exportPath;
  saveEmployeesToFile();
  activeFile = prevFile;
}

function getEmployees() {
  return employees;
}

function addEmployees(emp) {
  emp.id = nextId++;
  employees.push(emp);
  saveEmployeesToFile();
  return emp;
}

function updateEmployees(id, updatedData) {
  const index = employees.findIndex(emp => String(emp.id) === String(id));
  if (index === -1) return null;
  employees[index] = { ...employees[index], ...updatedData };
  saveEmployeesToFile();
  return employees[index];
}

function deleteEmployees(id) {
  const index = employees.findIndex(emp => String(emp.id) === String(id));
  if (index === -1) return null;
  const deleted = employees.splice(index, 1);
  saveEmployeesToFile();
  return deleted[0];
}

function getStatistics() {
  const totalEmployees = employees.length;
  const manEmployees = employees.filter(e => (e.jenisKelamin || '').toLowerCase() === 'laki-laki').length;
  const womanEmployees = employees.filter(e => (e.jenisKelamin || '').toLowerCase() === 'perempuan').length;

  const departmentCounts = {};
  employees.forEach(e => {
    const dept = (e.departemen || "Unknown").trim();
    departmentCounts[dept] = (departmentCounts[dept] || 0) + 1;
  });

  return {
    totalEmployees,
    genders: { manEmployees, womanEmployees },
    departments: departmentCounts
  };
}

module.exports = {
  loadEmployeesFromFile,
  setActiveFiles,
  exportFiles,
  getEmployees,
  addEmployees,
  updateEmployees,
  deleteEmployees,
  getStatistics
};
