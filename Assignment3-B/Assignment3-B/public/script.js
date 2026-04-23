const API = "http://localhost:3000/api/users";
let currentUserId = null;
let currentUserData = null;

function setButtonLoading(buttonId, isLoading, originalText) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  if (isLoading) {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processing...`;
  } else {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

// Register
async function register() {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const role = document.getElementById("role").value.trim();
  const github = document.getElementById("github").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!name || !email || !role || !github || !password) {
    return alert("Please fill in all fields.");
  }

  setButtonLoading("registerBtn", true);

  try {
    const res = await fetch(`${API}/register`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ name, email, role, github, password })
    });

    const data = await res.json();
    
    if (res.ok || data.success) {
      alert("Registered Successfully! Please log in.");
      localStorage.setItem("userEmail", email);
      window.location.href = "login.html";
    } else {
      alert(data.message || "Registration failed.");
    }
  } catch (error) {
    alert("Network error. Please try again later.");
    console.error(error);
  } finally {
    setButtonLoading("registerBtn", false, `<span>Register</span> <i class="fa-solid fa-user-plus"></i>`);
  }
}

// Login - Modified to store userId
async function login() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    return alert("Please enter both email and password.");
  }

  setButtonLoading("loginBtn", true);

  try {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("userEmail", email);
      // Fetch user ID from the database
      const token = data.token;
      const getAllRes = await fetch(API, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const users = await getAllRes.json();
      const user = users.find(u => u.email === email);
      if (user) {
        localStorage.setItem("userId", user._id);
      }
      window.location.href = "dashboard.html";
    } else {
      alert(data.message || "Invalid credentials.");
    }
  } catch (error) {
    alert("Network error. Please try again later.");
    console.error(error);
  } finally {
    setButtonLoading("loginBtn", false, `<span>Login</span> <i class="fa-solid fa-arrow-right"></i>`);
  }
}

// Load User Profile - Modified to show Edit and Delete buttons
async function loadUsers() {
  try {
    const token = localStorage.getItem("token");
    const currentUserEmail = localStorage.getItem("userEmail");
    
    const res = await fetch(API, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    
    const users = await res.json();
    const myProfileContainer = document.getElementById("myProfileContainer");
    myProfileContainer.innerHTML = "";

    if (Array.isArray(users)) {
      const currentUser = users.find(user => user.email === currentUserEmail);

      if (currentUser) {
        currentUserId = currentUser._id;
        currentUserData = currentUser;
        localStorage.setItem("userId", currentUser._id);

        const userRole = currentUser.role || "Member";
        const userGithub = currentUser.github || "N/A";

        myProfileContainer.innerHTML = `
          <div class="my-profile-card">
            <div class="user-card-content">
              <div class="user-avatar">
                <i class="fa-solid fa-circle-user"></i>
              </div>
              <div class="user-details">
                <h4>${currentUser.name}</h4>
                <p><i class="fa-solid fa-envelope"></i> ${currentUser.email}</p>
                <p><i class="fa-solid fa-briefcase"></i> ${userRole}</p>
                <p><i class="fa-brands fa-github"></i> ${userGithub}</p>
              </div>
            </div>
            <div class="profile-actions">
              <button onclick="openEditModal()" class="btn-edit">
                <i class="fa-solid fa-edit"></i> Edit Profile
              </button>
              <button onclick="openDeleteModal()" class="btn-delete">
                <i class="fa-solid fa-trash"></i> Delete Account
              </button>
            </div>
          </div>
        `;
      } else {
        myProfileContainer.innerHTML = "<p>User profile not found.</p>";
      }
    } else {
      myProfileContainer.innerHTML = "<p>Error loading profile data.</p>";
    }
  } catch (error) {
    console.error("Failed to fetch user:", error);
    document.getElementById("myProfileContainer").innerHTML = "<p>Network error loading profile.</p>";
  }
}

// Modal Functions
function openEditModal() {
  if (!currentUserData) {
    alert("User data not loaded. Please refresh the page.");
    return;
  }

  // Pre-fill the form with current user data
  document.getElementById("editName").value = currentUserData.name;
  document.getElementById("editRole").value = currentUserData.role;
  document.getElementById("editGithub").value = currentUserData.github;
  document.getElementById("editPassword").value = "";

  document.getElementById("editModal").style.display = "block";
}

function closeEditModal() {
  document.getElementById("editModal").style.display = "none";
}

function openDeleteModal() {
  document.getElementById("deleteModal").style.display = "block";
}

function closeDeleteModal() {
  document.getElementById("deleteModal").style.display = "none";
}

// Update Profile
async function updateProfile() {
  const name = document.getElementById("editName").value.trim();
  const role = document.getElementById("editRole").value.trim();
  const github = document.getElementById("editGithub").value.trim();
  const password = document.getElementById("editPassword").value.trim();

  if (!name || !role || !github) {
    alert("Please fill in all required fields.");
    return;
  }

  setButtonLoading("updateBtn", true);

  try {
    const token = localStorage.getItem("token");
    const updateData = { name, role, github };
    
    if (password) {
      updateData.password = password;
    }

    const res = await fetch(`${API}/${currentUserId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(updateData)
    });

    const data = await res.json();

    if (data.success || res.ok) {
      alert("Profile updated successfully!");
      closeEditModal();
      loadUsers(); // Reload profile
    } else {
      alert(data.message || "Update failed.");
    }
  } catch (error) {
    alert("Network error. Please try again later.");
    console.error(error);
  } finally {
    setButtonLoading("updateBtn", false, `<i class="fa-solid fa-save"></i> Save Changes`);
  }
}

// Delete Account
async function confirmDelete() {
  const confirmMessage = prompt('Type "DELETE" to confirm account deletion:');
  
  if (confirmMessage !== "DELETE") {
    alert("Deletion cancelled. You did not type 'DELETE'.");
    return;
  }

  setButtonLoading("confirmDeleteBtn", true);

  try {
    const token = localStorage.getItem("token");

    const res = await fetch(`${API}/${currentUserId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const data = await res.json();

    if (data.success || res.ok) {
      alert("Account deleted successfully. You will be logged out now.");
      localStorage.removeItem("token");
      localStorage.removeItem("userEmail");
      localStorage.removeItem("userId");
      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);
    } else {
      alert(data.message || "Deletion failed.");
      setButtonLoading("confirmDeleteBtn", false, `<i class="fa-solid fa-trash"></i> Yes, Delete My Account`);
    }
  } catch (error) {
    alert("Network error. Please try again later.");
    console.error(error);
    setButtonLoading("confirmDeleteBtn", false, `<i class="fa-solid fa-trash"></i> Yes, Delete My Account`);
  }
}

// Edit Form Submit
const editForm = document.getElementById("editForm");
if (editForm) {
  editForm.addEventListener("submit", (e) => {
    e.preventDefault();
    updateProfile();
  });
}

// Close modals when clicking outside
window.onclick = (event) => {
  const editModal = document.getElementById("editModal");
  const deleteModal = document.getElementById("deleteModal");
  
  if (event.target === editModal) {
    closeEditModal();
  }
  if (event.target === deleteModal) {
    closeDeleteModal();
  }
};

// Logout
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("userEmail");
  localStorage.removeItem("userId");
  window.location.href = "login.html";
}

// Auto load on dashboard
if (window.location.pathname.includes("dashboard.html")) {
  if (!localStorage.getItem("token")) {
    window.location.href = "login.html";
  } else {
    loadUsers();
  }
}