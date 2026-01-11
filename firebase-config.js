// Make sure Firebase is loaded first
document.addEventListener('DOMContentLoaded', function() {
    // Your web app's Firebase configuration
    const firebaseConfig = {
  apiKey: "AIzaSyBXGeHoQyXdoubD-a4Xfj-qXhfkpIY9dmk",
  authDomain: "mentalhealthgame-f2b03.firebaseapp.com",
  projectId: "mentalhealthgame-f2b03",
  storageBucket: "mentalhealthgame-f2b03.firebasestorage.app",
  messagingSenderId: "10088498967",
  appId: "1:10088498967:web:1d7c3cd84c6c92b2f4d952"
};

    // Initialize Firebase
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }

    // Initialize Firebase services
    window.auth = firebase.auth();
    window.db = firebase.firestore();
    
    // Optional: Enable persistence
    window.db.enablePersistence()
        .catch((err) => {
            console.log("Firebase persistence error: ", err);
        });
    
    console.log("Firebase initialized successfully");
});