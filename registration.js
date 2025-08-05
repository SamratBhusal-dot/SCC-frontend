// This file contains pure JavaScript. Do NOT include <script> tags here.

// Define your deployed backend URL here
// IMPORTANT: Ensure this matches your actual Render backend service URL
const backendUrl = 'https://scc-backend-ev2n.onrender.com'; // Use your actual Render backend URL

document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.querySelector(".register-form");

  // Register form submission
  registerForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const username = document.getElementById("regUsername").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return; // Stop the function if passwords don't match
    }

    try {
      // Use the correctly cased 'backendUrl' constant for your fetch request
      const res = await fetch(`${backendUrl}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        alert("Registration successful! You can now log in.");
        window.location.href = "index.html"; // Redirect to login page after successful registration
      } else {
        alert(data.error || "Registration failed");
      }
    } catch (error) {
      console.error("Error during registration:", error);
      alert("An error occurred during registration. Please try again.");
    }
  });
});
