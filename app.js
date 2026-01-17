const CONFIG = {
  projectId: "P38NICn4gxJhjG8rRQxhSI421M3F",
  apiBase: "https://api.descope.com/v1/auth/otp",
  storageKeys: {
    sessionJwt: "descope_session_jwt",
    refreshJwt: "descope_refresh_jwt",
    user: "descope_user",
  },
};

const state = {
  currentEmail: "",
  isLoading: false,
};

const elements = {
  emailForm: null,
  otpForm: null,
  emailInput: null,
  otpInput: null,
  statusBox: null,
  userInfo: null,
  maskedEmail: null,
  sendOtpBtn: null,
  verifyOtpBtn: null,
};

function initElements() {
  elements.emailForm = document.getElementById("emailForm");
  elements.otpForm = document.getElementById("otpForm");
  elements.emailInput = document.getElementById("emailInput");
  elements.otpInput = document.getElementById("otpInput");
  elements.statusBox = document.getElementById("statusBox");
  elements.userInfo = document.getElementById("userInfo");
  elements.maskedEmail = document.getElementById("maskedEmail");
  elements.sendOtpBtn = document.getElementById("sendOtpBtn");
  elements.verifyOtpBtn = document.getElementById("verifyOtpBtn");
}

function showStatus(message, type) {
  if (!elements.statusBox) return;
  elements.statusBox.textContent = message;
  elements.statusBox.className = `status-box ${type}`;
}

function hideStatus() {
  if (!elements.statusBox) return;
  elements.statusBox.className = "status-box";
}

function showUserInfo(user) {
  const emailEl = document.getElementById("userEmail");
  const userIdEl = document.getElementById("userId");
  const loginTimeEl = document.getElementById("loginTime");

  if (emailEl)
    emailEl.textContent = user?.email || user?.loginIds?.[0] || "N/A";
  if (userIdEl) userIdEl.textContent = user?.userId || "N/A";
  if (loginTimeEl) loginTimeEl.textContent = new Date().toLocaleString();

  if (elements.userInfo) elements.userInfo.classList.add("show");
  if (elements.emailForm) elements.emailForm.classList.add("hidden");
  if (elements.otpForm) elements.otpForm.classList.add("hidden");
}

function setButtonLoading(button, loading, text = "") {
  if (!button) return;
  if (loading) {
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span>${text || "Processing..."}`;
  } else {
    button.disabled = false;
    button.textContent = text;
  }
}

function showEmailForm() {
  if (elements.emailForm) elements.emailForm.classList.remove("hidden");
  if (elements.otpForm) elements.otpForm.classList.add("hidden");
  if (elements.emailInput) elements.emailInput.focus();
}

function showOtpForm() {
  if (elements.emailForm) elements.emailForm.classList.add("hidden");
  if (elements.otpForm) elements.otpForm.classList.remove("hidden");
  if (elements.otpInput) elements.otpInput.focus();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidOtp(code) {
  return code.length === 6 && /^\d+$/.test(code);
}

function saveSession(data) {
  localStorage.setItem(CONFIG.storageKeys.sessionJwt, data.sessionJwt);
  localStorage.setItem(CONFIG.storageKeys.refreshJwt, data.refreshJwt);
  localStorage.setItem(CONFIG.storageKeys.user, JSON.stringify(data.user));
}

function getStoredUser() {
  const userStr = localStorage.getItem(CONFIG.storageKeys.user);
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
  return null;
}

function getSessionJwt() {
  return localStorage.getItem(CONFIG.storageKeys.sessionJwt);
}

function clearSession() {
  localStorage.removeItem(CONFIG.storageKeys.sessionJwt);
  localStorage.removeItem(CONFIG.storageKeys.refreshJwt);
  localStorage.removeItem(CONFIG.storageKeys.user);
}

async function sendOTP() {
  const email = elements.emailInput?.value.trim();

  if (!email) {
    showStatus("Please enter your email address", "error");
    return;
  }

  if (!isValidEmail(email)) {
    showStatus("Please enter a valid email address", "error");
    return;
  }

  state.currentEmail = email;
  setButtonLoading(elements.sendOtpBtn, true, "Sending...");
  hideStatus();

  try {
    const response = await fetch(`${CONFIG.apiBase}/signup-in/email`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CONFIG.projectId}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        loginId: email,
        email: email,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log("OTP sent successfully:", data);
      showStatus("Verification code sent to your email", "success");

      if (elements.maskedEmail) {
        elements.maskedEmail.textContent = data.maskedEmail || email;
      }

      showOtpForm();
    } else {
      console.error("Failed to send OTP:", data);
      showStatus(
        data.errorDescription || data.errorMessage || "Failed to send code",
        "error",
      );
    }
  } catch (error) {
    console.error("Network error:", error);
    showStatus("Connection error. Please try again.", "error");
  } finally {
    setButtonLoading(elements.sendOtpBtn, false, "Send OTP Code");
  }
}

async function verifyOTP() {
  const code = elements.otpInput?.value.trim();

  if (!code) {
    showStatus("Please enter the verification code", "error");
    return;
  }

  if (!isValidOtp(code)) {
    showStatus("Code must be 6 digits", "error");
    return;
  }

  setButtonLoading(elements.verifyOtpBtn, true, "Verifying...");
  hideStatus();

  try {
    const response = await fetch(`${CONFIG.apiBase}/verify/email`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CONFIG.projectId}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        loginId: state.currentEmail,
        code: code,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      console.log("Verification successful:", data);
      console.log("Session JWT:", data.sessionJwt);
      console.log("User:", data.user);

      saveSession(data);
      showStatus("Successfully signed in! Redirecting...", "success");

      setTimeout(() => {
        window.location.href = "https://libbyapp.com/";
      }, 1000);
    } else {
      console.error("Verification failed:", data);
      showStatus(
        data.errorDescription || data.errorMessage || "Invalid code",
        "error",
      );
    }
  } catch (error) {
    console.error("Network error:", error);
    showStatus("Connection error. Please try again.", "error");
  } finally {
    setButtonLoading(elements.verifyOtpBtn, false, "Verify Code");
  }
}

async function resendOTP() {
  if (elements.otpInput) elements.otpInput.value = "";
  showStatus("Sending new code...", "loading");

  try {
    const response = await fetch(`${CONFIG.apiBase}/signup-in/email`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CONFIG.projectId}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        loginId: state.currentEmail,
        email: state.currentEmail,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      showStatus("New code sent!", "success");
      if (elements.maskedEmail) {
        elements.maskedEmail.textContent =
          data.maskedEmail || state.currentEmail;
      }
    } else {
      showStatus(data.errorDescription || "Failed to resend code", "error");
    }
  } catch (error) {
    showStatus("Connection error", "error");
  }
}

function changeEmail() {
  if (elements.otpInput) elements.otpInput.value = "";
  hideStatus();
  showEmailForm();
}

function handleLogout() {
  clearSession();
  window.location.reload();
}

function checkExistingSession() {
  const user = getStoredUser();
  const sessionJwt = getSessionJwt();

  if (user && sessionJwt) {
    window.location.href = "https://libbyapp.com/";
    return true;
  }
  return false;
}

function setupEventListeners() {
  if (elements.emailInput) {
    elements.emailInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") sendOTP();
    });
  }

  if (elements.otpInput) {
    elements.otpInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") verifyOTP();
    });

    elements.otpInput.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "");
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initElements();
  setupEventListeners();
  checkExistingSession();
});

window.DescopeOTP = {
  sendOTP,
  verifyOTP,
  resendOTP,
  changeEmail,
  handleLogout,
  getSessionJwt,
  getStoredUser,
  clearSession,
};
