const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/authMiddleware");

const {
  registerUser,
  loginUser,
  getUsers,
  updateUser,
  deleteUser
} = require("../controllers/userController");

// CRUD APIs
router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/", authenticate, getUsers);
router.put("/:id", authenticate, updateUser);
router.delete("/:id", authenticate, deleteUser);

module.exports = router;