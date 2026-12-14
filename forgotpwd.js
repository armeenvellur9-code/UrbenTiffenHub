function sendResetLink() {
  const email = document.getElementById("email").value;

  if (email === "") {
    alert("Please enter your email");
    return;
  }

  alert("Reset link sent to " + email);

  window.location.href = "reset-password.html";
}

function resetPassword() {
  const newPass = document.getElementById("newPassword").value;
  const confirmPass = document.getElementById("confirmPassword").value;

  if (newPass === "" || confirmPass === "") {
    alert("Please fill all fields");
    return;
  }

  if (newPass !== confirmPass) {
    alert("Passwords do not match");
    return;
  }

  alert("Password updated successfully!");
  window.location.href = "login.html";
}