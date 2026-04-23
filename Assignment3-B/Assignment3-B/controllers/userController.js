const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register
exports.registerUser = async (req, res) => {
  try {
    const { name, email, role, github, password } = req.body;

    // 1. Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    // 2. Hash password and create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      role,
      github,
      password: hashedPassword
    });

    // 3. Return success without the password
    res.status(201).json({ 
      success: true, 
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        github: user.github
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error during registration" });
  }
};

// Login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // Fallback secret added just in case JWT_SECRET is missing from your .env
    const secret = process.env.JWT_SECRET || "default_development_secret";
    const token = jwt.sign({ id: user._id }, secret, { expiresIn: "1d" });

    res.json({ success: true, token });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error during login" });
  }
};

// Get Users
exports.getUsers = async (req, res) => {
  try {
    // .select("-password") ensures passwords are never sent to the frontend
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Server error fetching users" });
  }
};

// Update User
exports.updateUser = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const updateId = req.params.id;

    // Security: Users can only update their own account
    if (userId !== updateId) {
      return res.status(403).json({ message: "Unauthorized: You can only update your own account" });
    }

    // Allow updating: name, role, github (NOT email or password via this route)
    const allowedUpdates = ["name", "role", "github"];
    const updates = {};
    
    allowedUpdates.forEach(field => {
      if (req.body[field]) {
        updates[field] = req.body[field];
      }
    });

    // Special handling for password update if needed
    if (req.body.password) {
      updates.password = await bcrypt.hash(req.body.password, 10);
    }

    const user = await User.findByIdAndUpdate(updateId, updates, { new: true }).select("-password");
    
    if (!user) return res.status(404).json({ message: "User not found" });
    
    res.json({ 
      success: true,
      message: "Profile updated successfully",
      user 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error updating user" });
  }
};

// Delete User
exports.deleteUser = async (req, res) => {
  try {
    const userId = req.userId; // From auth middleware
    const deleteId = req.params.id;

    // Security: Users can only delete their own account
    if (userId !== deleteId) {
      return res.status(403).json({ message: "Unauthorized: You can only delete your own account" });
    }

    const user = await User.findByIdAndDelete(deleteId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    res.json({ 
      success: true,
      message: "Account deleted successfully" 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error deleting user" });
  }
};