document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    
    // Wait for Firebase to be initialized
    const checkFirebase = setInterval(function() {
        if (window.db) {
            clearInterval(checkFirebase);
            initAuth();
        }
    }, 100);
    
    function initAuth() {
        if (loginForm) {
            loginForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const username = document.getElementById('username').value;
                const password = document.getElementById('password').value;
                
                // Simple validation
                if (!username || !password) {
                    showError('Please enter both username and password');
                    return;
                }
                
                try {
                    // Show loading state
                    const loginBtn = loginForm.querySelector('button[type="submit"]');
                    const originalText = loginBtn.textContent;
                    loginBtn.textContent = 'Logging in...';
                    loginBtn.disabled = true;
                    
                    // Query Firestore for the user
                    const usersRef = window.db.collection('parents');
                    const snapshot = await usersRef.where('username', '==', username).get();
                    
                    if (snapshot.empty) {
                        showError('Invalid username or password');
                        loginBtn.textContent = originalText;
                        loginBtn.disabled = false;
                        return;
                    }
                    
                    // Get user document
                    const userDoc = snapshot.docs[0];
                    const userData = userDoc.data();
                    
                    // Hash the provided password with SHA-256
                    const encoder = new TextEncoder();
                    const data = encoder.encode(password);
                    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
                    const hashArray = Array.from(new Uint8Array(hashBuffer));
                    const hashedPassword = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                    
                    // Compare hashed passwords
                    if (userData.password === hashedPassword) {
                        // Store user data in localStorage
                        localStorage.setItem('currentUser', JSON.stringify({
                            id: userDoc.id,
                            username: userData.username,
                            name: userData.name || '',
                            email: userData.email || ''
                        }));
                        
                        // Redirect to dashboard
                        window.location.href = 'dashboard.html';
                    } else {
                        showError('Invalid username or password');
                    }
                    
                    // Restore button state
                    loginBtn.textContent = originalText;
                    loginBtn.disabled = false;
                    
                } catch (error) {
                    console.error('Login error:', error);
                    showError('An error occurred during login. Please try again.');
                    
                    // Restore button state
                    const loginBtn = loginForm.querySelector('button[type="submit"]');
                    loginBtn.textContent = 'Login';
                    loginBtn.disabled = false;
                }
            });
        }
        
        // Check if user is authenticated when accessing dashboard
        if (window.location.pathname.endsWith('dashboard.html')) {
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            if (!currentUser) {
                window.location.href = 'index.html';
            }
        }
    }
});

// Logout functionality
document.addEventListener('DOMContentLoaded', function() {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            showConfirm('Are you sure you want to logout?', function() {
                localStorage.removeItem('currentUser');
                window.location.href = 'index.html';
            });
        });
    }
});