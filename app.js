const API_URL = '/api';

// Navigation & Routing
const navLinks = {
  'nav-home': 'page-home',
  'nav-competitions': 'page-competitions',
  'nav-rules': 'page-rules',
  'nav-admin': 'page-admin',
};

for (const [navId, pageId] of Object.entries(navLinks)) {
  const el = document.getElementById(navId);
  if (el) {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showPage(pageId);
      
      // Update active nav link
      document.querySelectorAll('.links a').forEach(link => link.classList.remove('active'));
      el.classList.add('active');
    });
  }
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
}

// Global user state (mock persistence)
let currentUser = null;

// Home Page: Registration Form
const regForm = document.getElementById('form-register');
const regErrorMsg = document.getElementById('reg-error');

if (regForm) {
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    regErrorMsg.textContent = '';
    
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const country = document.getElementById('reg-country').value.trim();
    const age = parseInt(document.getElementById('reg-age').value);

    if (age < 18) {
      regErrorMsg.textContent = 'You must be at least 18 years old to participate.';
      return;
    }

    try {
      const res = await fetch(`${API_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, country, age })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register');

      currentUser = data.user;
      
      // Switch to competitions page
      showPage('page-competitions');
      document.getElementById('nav-home').classList.remove('active');
      document.getElementById('nav-competitions').classList.add('active');
      
    } catch (error) {
      regErrorMsg.textContent = error.message;
    }
  });
}

// Competitions Page: Enrollment Logic
const modal = document.getElementById('enroll-modal');
const paymentSection = document.getElementById('payment-section');
const compMsg = document.getElementById('comp-message');

window.openEnrollmentModal = function(type) {
  document.getElementById('enroll-type').value = type;
  document.getElementById('enroll-error').textContent = '';
  
  if (currentUser) {
      document.getElementById('enroll-email').value = currentUser.email;
  }
  
  if (type === 'paid') {
      paymentSection.style.display = 'block';
  } else {
      paymentSection.style.display = 'none';
  }
  
  modal.classList.add('flex');
}

window.closeEnrollmentModal = function() {
  modal.classList.remove('flex');
}

const enrollForm = document.getElementById('form-enroll');
if (enrollForm) {
  enrollForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const type = document.getElementById('enroll-type').value;
    const email = document.getElementById('enroll-email').value.trim();
    const termsAccepted = document.getElementById('enroll-terms').checked;
    const errorEl = document.getElementById('enroll-error');
    
    errorEl.textContent = '';
    
    if (!termsAccepted) {
        errorEl.textContent = 'You must accept the terms.';
        return;
    }

    if (!currentUser || currentUser.email !== email) {
        errorEl.textContent = 'Please register on the Home page first, or use your registered email.';
        return;
    }

    try {
      const res = await fetch(`${API_URL}/competitions/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              userId: currentUser._id,
              competitionType: type,
              paymentMethod: type === 'paid' ? 'crypto' : null
          })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enroll');
      
      closeEnrollmentModal();
      compMsg.style.display = 'block';
      compMsg.textContent = `Successfully enrolled in the ${type} competition!`;
      setTimeout(() => compMsg.style.display = 'none', 5000);
      enrollForm.reset();
      
    } catch (error) {
       errorEl.textContent = error.message;
    }
  });
}

// --- ADMIN LOGIN LOGIC ---
let adminToken = null;
const adminLoginForm = document.getElementById('form-admin-login');
if (adminLoginForm) {
  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('admin-user').value.trim();
    const password = document.getElementById('admin-pass').value.trim();
    const errorEl = document.getElementById('admin-error');
    errorEl.textContent = '';
    
    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      
      adminToken = data.token;
      document.getElementById('admin-login-section').style.display = 'none';
      document.getElementById('admin-dashboard-section').style.display = 'grid';
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}

// Admin Dashboard fetching
window.fetchAdminUsers = async function() {
   if (!adminToken) return alert('Please login first');
   try {
     const res = await fetch(`${API_URL}/admin/users`, {
       headers: { 'Authorization': `Bearer ${adminToken}` }
     });
     if (!res.ok) throw new Error('Failed to load users');
     const users = await res.json();
     const tbody = document.querySelector('#users-table tbody');
     tbody.innerHTML = '';
     users.forEach(u => {
         tbody.innerHTML += `<tr>
             <td>${u.name}</td>
             <td>${u.email}</td>
             <td>${u.country}</td>
             <td>${u.age}</td>
         </tr>`;
     });
   } catch(e) {
     alert('Failed to load users: Ensure backend is running.');
   }
}

window.fetchAdminEntries = async function() {
   if (!adminToken) return alert('Please login first');
   try {
     const res = await fetch(`${API_URL}/admin/competitions`, {
       headers: { 'Authorization': `Bearer ${adminToken}` }
     });
     if (!res.ok) throw new Error('Failed to load entries');
     const entries = await res.json();
     const tbody = document.querySelector('#entries-table tbody');
     tbody.innerHTML = '';
     entries.forEach(e => {
         const userName = e.userId ? e.userId.name : 'Unknown';
         const userEmail = e.userId ? e.userId.email : 'Unknown';
         tbody.innerHTML += `<tr>
             <td>${userName}</td>
             <td>${userEmail}</td>
             <td style="text-transform: capitalize;">${e.competitionType}</td>
             <td><span class="badge ${e.paymentStatus === 'completed' ? 'badge-free' : 'badge-paid'}">${e.paymentStatus}</span></td>
         </tr>`;
     });
   } catch(e) {
     alert('Failed to load entries: Ensure backend is running.');
   }
}
