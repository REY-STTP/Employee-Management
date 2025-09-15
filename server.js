const express = require("express");
const cors = require("cors");
const path = require("path");

const employeeRoutes = require("./routes/employeeRoutes");
const errorHandler = require("./middleware/errorHandler");
const { loadEmployeesFromFile } = require("./models/employeeModel");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

loadEmployeesFromFile();

app.use("/api", employeeRoutes);

app.use(errorHandler);

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ Server berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
