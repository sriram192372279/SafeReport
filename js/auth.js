import { auth } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    onAuthStateChanged,
    signOut,
    GoogleAuthProvider,
    signInWithPopup,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { db } from './firebase-config.js';
import { doc, setDoc, getDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Initialize Lucide icons if available
if (window.lucide) {
    window.lucide.createIcons();
}

// DOM Elements
const authForm = document.getElementById('auth-form');
const googleLoginBtn = document.getElementById('google-login-btn');
const forgotPasswordBtn = document.getElementById('forgot-password');
const toggleAuth = document.getElementById('toggle-auth');
const authTitle = document.getElementById('auth-title');
const submitBtn = document.getElementById('submit-btn');
const regFields = document.getElementById('register-fields');
const toggleText = document.getElementById('toggle-text');

let isLoginMode = true;

// --- UI Logic ---
if (toggleAuth) {
    toggleAuth.addEventListener('click', () => {
        isLoginMode = !isLoginMode;
        console.log(`Switching to ${isLoginMode ? 'Login' : 'Signup'} mode`);
        
        if (isLoginMode) {
            authTitle.innerText = "Citizen Login";
            submitBtn.innerText = "Sign In to Dashboard";
            toggleText.innerText = "Don't have an account?";
            toggleAuth.innerText = "Create Account";
            regFields.style.display = "none";
            if (forgotPasswordBtn) forgotPasswordBtn.style.display = "block";
        } else {
            authTitle.innerText = "Create Account";
            submitBtn.innerText = "Register New Account";
            toggleText.innerText = "Already have an account?";
            toggleAuth.innerText = "Sign In";
            regFields.style.display = "block";
            if (forgotPasswordBtn) forgotPasswordBtn.style.display = "none";
        }
    });
}

// --- Auth Logic ---

// Helper to set button loading state
function setLoading(loading, text) {
    if (!submitBtn) return;
    if (loading) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="spinner"></span> Processing...`;
        submitBtn.style.opacity = '0.7';
    } else {
        submitBtn.disabled = false;
        submitBtn.innerText = text;
        submitBtn.style.opacity = '1';
    }
}

// Email/Password Auth
if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const originalBtnText = submitBtn.innerText;
        
        setLoading(true);
        
        try {
            let userCredential;
            if (isLoginMode) {
                console.log("Attempting Login...");
                userCredential = await signInWithEmailAndPassword(auth, email, password);
                console.log("Login success:", userCredential.user.email);
            } else {
                const fullName = document.getElementById('full-name').value.trim();
                const phone = document.getElementById('phone').value.trim();
                
                if (!fullName || !phone) {
                    throw new Error("Please fill in all registration fields.");
                }

                console.log("Attempting Signup...");
                userCredential = await createUserWithEmailAndPassword(auth, email, password);
                console.log("Signup success:", userCredential.user.email);
                
                // Store extra user details in Firestore
                await storeUserData(userCredential.user, {
                    displayName: fullName,
                    phoneNumber: phone
                });
            }
            
            // Redirect after successful auth
            console.log("Redirecting to dashboard...");
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error("Auth Error:", error.code, error.message);
            setLoading(false, originalBtnText);
            handleAuthError(error);
        }
    });
}

// Google Sign-In
if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', async () => {
        const provider = new GoogleAuthProvider();
        try {
            console.log("Initiating Google Login...");
            const result = await signInWithPopup(auth, provider);
            console.log("Google Login success:", result.user.email);
            
            // Store user details if they don't exist
            await storeUserData(result.user);
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error("Google Auth Error:", error.code, error.message);
            handleAuthError(error);
        }
    });
}

// Forgot Password
if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value.trim();
        if (!email) {
            alert("Please enter your email address first.");
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email);
            alert("Password reset link sent to your email!");
        } catch (error) {
            handleAuthError(error);
        }
    });
}

async function storeUserData(user, extraData = {}) {
    try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        if (!userSnap.exists()) {
            await setDoc(userRef, {
                uid: user.uid,
                email: user.email,
                displayName: extraData.displayName || user.displayName || 'Anonymous Citizen',
                phoneNumber: extraData.phoneNumber || user.phoneNumber || '',
                createdAt: serverTimestamp(),
                role: 'citizen',
                profileComplete: !!extraData.displayName
            });
            console.log("User data stored in Firestore.");
        }
    } catch (e) {
        console.error("Error storing user data:", e);
        // We don't block the user if Firestore fails, as they are already authenticated
    }
}

// Unified Error Handling for Firebase
function handleAuthError(error) {
    let message = "An error occurred during authentication.";
    
    if (error.message && !error.code) {
        message = error.message;
    } else {
        switch (error.code) {
            case 'auth/invalid-credential':
                message = "Invalid email or password. If you don't have an account, click 'Create Account' below.";
                break;
            case 'auth/user-not-found':
                message = "No account found with this email. Please sign up first.";
                break;
            case 'auth/wrong-password':
                message = "Incorrect password. Try again or reset it.";
                break;
            case 'auth/email-already-in-use':
                message = "This email is already registered. Try signing in instead.";
                break;
            case 'auth/weak-password':
                message = "Password should be at least 6 characters long.";
                break;
            case 'auth/popup-closed-by-user':
                message = "Google login window was closed before completion.";
                break;
            case 'auth/cancelled-by-user':
                message = "The request was cancelled.";
                break;
            default:
                message = error.message;
        }
    }
    
    alert(message);
}


