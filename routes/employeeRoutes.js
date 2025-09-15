const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

const {
  getAllEmployees,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  importFile,
  exportFile,
  getStatistic
} = require("../controllers/employeeController");

router.get("/employees", getAllEmployees);
router.post("/employees", addEmployee);
router.put("/employees/:id", updateEmployee);
router.delete("/employees/:id", deleteEmployee);

router.get("/statistics", getStatistic);

router.post("/import", upload.single("file"), importFile);
router.get("/export", exportFile);

module.exports = router;
