// This file contains pure JavaScript. Do NOT include <script> tags here.

// Define your deployed backend URL here
// IMPORTANT: Ensure this matches your actual Render backend service URL
const backendUrl = 'https://scc-backend-ev2n.onrender.com'; // Use your actual Render backend URL

document.querySelector(".login-form").addEventListener("submit", async function (e) {
  e.preventDefault(); // Prevents the default form submission (page reload)

  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  try {
    // Use the correctly cased 'backendUrl' constant for your fetch request
    const res = await fetch(`${backendUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json(); // Always try to parse JSON, even for errors

    if (res.ok) { // Check if the response status is 2xx (success)
      alert("Login successful");
      localStorage.setItem("token", data.token); // Store the token
      window.location.href = "dashboard.html"; // Redirect to dashboard
    } else {
      // Handle login failure (e.g., wrong credentials)
      alert(data.error || "Login failed"); // Display error message from backend or a generic one
    }
  } catch (error) {
    // Handle network errors (e.g., server not running, no internet)
    console.error("Network or server error:", error);
    alert("Could not connect to the server. Please ensure the backend is running and accessible.");
  }
});
