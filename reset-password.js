document.addEventListener("DOMContentLoaded", function () {
  const resetPasswordModal = document.getElementById("resetPasswordModal");
  const changePasswordBtn = document.getElementById("changePasswordBtn");
  const closeResetModal = document.getElementById("closeResetModal");
  const resetPasswordBtn = document.getElementById("resetPasswordBtn");

  if (!resetPasswordModal || !changePasswordBtn) return;

  // Open modal
  changePasswordBtn.addEventListener("click", () => {
    resetPasswordModal.style.display = "block";
  });

  // Close modal
  closeResetModal.addEventListener("click", () => {
    resetPasswordModal.style.display = "none";
  });

  // Update password
  resetPasswordBtn.addEventListener("click", async () => {
    const newPassword = document.getElementById("newPassword").value.trim();

    if (!newPassword) {
      showError("Please enter a new password.");
      return;
    }

    try {
      // Get logged-in parent
      const currentUser = JSON.parse(localStorage.getItem("currentUser"));

      if (!currentUser || !currentUser.id) {
        showError("Session expired. Please log in again.");
        return;
      }

      const userRef = window.db.collection("parents").doc(currentUser.id);

      // Hash password (same logic you already use)
      const encoder = new TextEncoder();
      const data = encoder.encode(newPassword);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashedPassword = hashArray
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      await userRef.update({ password: hashedPassword });

      alert("Password successfully updated!");
      resetPasswordModal.style.display = "none";
      document.getElementById("newPassword").value = "";

    } catch (error) {
      console.error("Error updating password:", error);
      showError("Failed to update password. Try again.");
    }
  });

  // Close when clicking outside modal
  window.addEventListener("click", (e) => {
    if (e.target === resetPasswordModal) {
      resetPasswordModal.style.display = "none";
    }
  });
});
