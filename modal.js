// Modal functionality
function showError(message) {
    const modal = document.getElementById('errorModal');
    const errorMessage = document.getElementById('errorMessage');
    
    errorMessage.textContent = message;
    modal.style.display = 'block';
}

function showConfirm(message, callback) {
    const modal = document.getElementById('confirmModal');
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmCancel = document.getElementById('confirmCancel');
    const confirmOk = document.getElementById('confirmOk');
    
    confirmMessage.textContent = message;
    modal.style.display = 'block';
    
    // Set up event listeners
    confirmCancel.onclick = function() {
        modal.style.display = 'none';
    };
    
    confirmOk.onclick = function() {
        modal.style.display = 'none';
        if (callback) callback();
    };
}

// Close modals when clicking on X or outside
document.addEventListener('DOMContentLoaded', function() {
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.close');
    
    // Close modal when clicking on X
    closeButtons.forEach(button => {
        button.onclick = function() {
            this.closest('.modal').style.display = 'none';
        };
    });
    
    // Close modal when clicking outside
    window.onclick = function(event) {
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    };
});