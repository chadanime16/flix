let isLogin = true;

const loginTab = document.getElementById('login-tab');
const signupTab = document.getElementById('signup-tab');
const authForm = document.getElementById('auth-form');
const usernameGroup = document.getElementById('username-group');
const btnText = document.getElementById('btn-text');
const messageEl = document.getElementById('message');

// Tab switching
loginTab.addEventListener('click', () => {
    isLogin = true;
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    usernameGroup.style.display = 'none';
    btnText.textContent = 'Login';
    messageEl.style.display = 'none';
});

signupTab.addEventListener('click', () => {
    isLogin = false;
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    usernameGroup.style.display = 'flex';
    btnText.textContent = 'Sign Up';
    messageEl.style.display = 'none';
});

// Form submission
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const username = document.getElementById('username').value;
    const pin = document.getElementById('pin').value;
    const submitBtn = authForm.querySelector('button[type="submit"]');
    
    messageEl.style.display = 'none';
    submitBtn.disabled = true;
    btnText.textContent = 'Processing...';
    
    try {
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
        const body = isLogin 
            ? { email, pin }
            : { email, username, pin };
        
        const response = await fetch(window.location.origin + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (isLogin) {
                localStorage.setItem('token', data.token);
                window.location.href = '/home.html';
            } else {
                messageEl.textContent = 'Account created! Please login.';
                messageEl.className = 'message success';
                messageEl.style.display = 'block';
                
                // Switch to login
                setTimeout(() => {
                    loginTab.click();
                    authForm.reset();
                }, 1500);
            }
        } else {
            messageEl.textContent = data.error || 'Something went wrong';
            messageEl.className = 'message error';
            messageEl.style.display = 'block';
        }
    } catch (error) {
        messageEl.textContent = 'Network error. Please try again.';
        messageEl.className = 'message error';
        messageEl.style.display = 'block';
    } finally {
        submitBtn.disabled = false;
        btnText.textContent = isLogin ? 'Login' : 'Sign Up';
    }
});
