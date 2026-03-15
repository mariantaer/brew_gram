// ----------------------
// GLOBAL VARIABLES
// ----------------------
let countdown = 60;
const resendBtn = document.getElementById("resendOtp");

// ----------------------
// REGISTER FORM
// ----------------------
document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!name || !email || !password || !confirmPassword) {
    return alert("Please fill in all fields");
  }
  if (password !== confirmPassword) return alert("Passwords do not match");

  try {
    const response = await fetch("http://localhost:5000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    // Always use data.message for alert
    if (data.message) alert(data.message);

    if (response.ok) {
      document.getElementById("registerStep").classList.remove("active");
      document.getElementById("otpStep").classList.add("active");

      // Store email in hidden input for OTP
      document.getElementById("userEmail").value = email;

      // Clear OTP inputs
      document.querySelectorAll(".otp-input").forEach(input => input.value = "");
      countdown = 60;
    }
  } catch (err) {
    console.error(err);
    alert("Something went wrong while registering");
  }
});

// ----------------------
// VERIFY OTP FORM
// ----------------------
document.getElementById("otpForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("userEmail").value;
  const otp = Array.from(document.querySelectorAll(".otp-input"))
                   .map(input => input.value.trim())
                   .join("");

  if (otp.length < 6) return alert("Please enter the 6-digit OTP");

  try {
    const response = await fetch("http://localhost:5000/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const data = await response.json();

    // Always use data.message
    if (data.message) alert(data.message);

    if (response.ok) {
      window.location.href = "login.html";
    }
  } catch (err) {
    console.error(err);
    alert("Something went wrong verifying OTP");
  }
});

// ----------------------
// RESEND OTP
// ----------------------
resendBtn?.addEventListener("click", async () => {
  const email = document.getElementById("userEmail").value;
  if (!email) return alert("User email not found");

  try {
    resendBtn.disabled = true;
    const response = await fetch("http://localhost:5000/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (data.message) alert(data.message);

    // Reset countdown only on success
    if (response.ok) {
      countdown = 60;
      document.querySelectorAll(".otp-input").forEach(input => input.value = "");
    } else {
      resendBtn.disabled = false;
    }
  } catch (err) {
    console.error(err);
    alert("Something went wrong resending OTP");
    resendBtn.disabled = false;
  }
});

// ----------------------
// COUNTDOWN TIMER
// ----------------------
setInterval(() => {
  if (!resendBtn) return;
  if (countdown > 0) {
    resendBtn.innerText = `Resend OTP (${countdown}s)`;
    resendBtn.disabled = true;
    countdown--;
  } else {
    resendBtn.innerText = "Resend OTP";
    resendBtn.disabled = false;
  }
}, 1000);

// ----------------------
// LOGIN FORM
// ----------------------
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const response = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    if (data.message) alert(data.message);

    if (response.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("userId", data.userId);
      window.location.href = "../pages/user-dashboard.html";
    }
  } catch (err) {
    console.error(err);
    alert("Something went wrong while logging in");
  }
});

// ----------------------
// CONTACT FORM - SAVE TO DATABASE
// ----------------------
document.getElementById("contactForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.querySelector("#contactForm input[name='name']").value.trim();
  const email = document.querySelector("#contactForm input[name='email']").value.trim();
  const message = document.querySelector("#contactForm textarea[name='message']").value.trim();

  if (!name || !email || !message) return alert("All fields are required");

  try {
    const response = await fetch("http://localhost:5000/api/auth/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, message }),
    });

    const data = await response.json();

    if (data.message) alert(data.message);

    if (response.ok) {
      // Clear the form
      document.getElementById("contactForm").reset();
    }
  } catch (err) {
    console.error(err);
    alert("Something went wrong sending your message");
  }
});
