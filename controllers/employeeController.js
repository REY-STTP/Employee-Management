const path = require("path");
const fs = require("fs");
const {
  getEmployees,
  addEmployees,
  updateEmployees,
  deleteEmployees,
  setActiveFiles,
  exportFiles,
  getStatistics
} = require("../models/employeeModel");

const getAllEmployees = (req, res) => {
  res.json({
    success: true,
    data: getEmployees()
  });
};


const addEmployee = (req, res) => {
  const newEmp = addEmployees(req.body);
  res.json({ success: true, message: "✅ Employee added", data: newEmp });
};

const updateEmployee = (req, res) => {
  const updated = updateEmployees(req.params.id, req.body);
  if (!updated) return res.status(404).json({ success: false, error: "Employee not found" });
  res.json({ success: true, message: "✅ Employee updated", data: updated });
};

const deleteEmployee = (req, res) => {
  const deleted = deleteEmployees(req.params.id);
  if (!deleted) return res.status(404).json({ success: false, error: "Employee not found" });
  res.json({ success: true, message: "✅ Employee deleted", data: deleted });
};

const importFile = (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const filePath = path.join(__dirname, "..", req.file.path);
  setActiveFiles(filePath);
  res.json({ message: "✅ File imported successfully", file: req.file.originalname });
};

const exportFile = (req, res) => {
  const exportPath = path.join(__dirname, "..", "export.xlsx");
  exportFiles(exportPath);

  res.download(exportPath, "export.xlsx", err => {
    if (err) console.error(err);
    fs.unlinkSync(exportPath);
  });
};

const getStatistic = (req, res) => {
  try {
    const stats = getStatistics();
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Error calculating statistics",
      data: { totalEmployees: 0, genders: {}, departments: {} }
    });
  }
};

module.exports = {
  getAllEmployees,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  importFile,
  exportFile,
  getStatistic
} 