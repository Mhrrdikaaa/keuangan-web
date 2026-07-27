const USERS_KEY = 'keuanganUsers';
const SESSION_KEY = 'keuanganSession';

function getSession() {
    const s = localStorage.getItem(SESSION_KEY);
    return s ? JSON.parse(s) : null;
}

function getUsers() {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function togglePassword(btn, inputId) {
    const input = document.getElementById(inputId);
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    const icon = btn.querySelector('use');
    icon.setAttribute('href', isPassword ? '#icon-eye-off' : '#icon-eye');
}

function showToast(message, type) {
    const container = document.querySelector('.toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(text);
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function init() {
    const session = getSession();
    if (!session) {
        location.href = 'index.html';
        return;
    }

    const user = getUsers().find(u => u.username === session.username);
    if (!user) {
        location.href = 'index.html';
        return;
    }

    document.getElementById('userDisplay').textContent = session.username;
    document.getElementById('displayUsername').textContent = session.username;
    document.getElementById('currentUsername').value = session.username;

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
    }

    document.getElementById('formUsername').addEventListener('submit', function(e) {
        e.preventDefault();
        const newUsername = document.getElementById('newUsername').value.trim();
        const password = document.getElementById('pwConfirmUsername').value;

        if (!newUsername) {
            showToast('Masukkan username baru!', 'error');
            return;
        }
        if (newUsername === user.username) {
            showToast('Username sama dengan yang sekarang!', 'error');
            return;
        }

        const users = getUsers();
        const current = users.find(u => u.username === user.username);

        if (!current || current.password !== password) {
            showToast('Password salah!', 'error');
            return;
        }

        if (users.find(u => u.username === newUsername)) {
            showToast('Username sudah digunakan!', 'error');
            return;
        }

        current.username = newUsername;
        saveUsers(users);

        localStorage.setItem(SESSION_KEY, JSON.stringify({ username: newUsername }));
        showToast('Username berhasil diubah!', 'success');

        document.getElementById('userDisplay').textContent = newUsername;
        document.getElementById('displayUsername').textContent = newUsername;
        document.getElementById('currentUsername').value = newUsername;
        document.getElementById('newUsername').value = '';
        document.getElementById('pwConfirmUsername').value = '';
    });

    document.getElementById('formPassword').addEventListener('submit', function(e) {
        e.preventDefault();
        const oldPw = document.getElementById('oldPassword').value;
        const newPw = document.getElementById('newPassword').value;
        const confirmPw = document.getElementById('confirmPassword').value;

        if (!oldPw || !newPw || !confirmPw) {
            showToast('Mohon isi semua field!', 'error');
            return;
        }
        if (newPw.length < 3) {
            showToast('Password minimal 3 karakter!', 'error');
            return;
        }
        if (newPw !== confirmPw) {
            showToast('Konfirmasi password tidak cocok!', 'error');
            return;
        }

        const users = getUsers();
        const current = users.find(u => u.username === user.username);

        if (!current || current.password !== oldPw) {
            showToast('Password saat ini salah!', 'error');
            return;
        }

        if (oldPw === newPw) {
            showToast('Password baru sama dengan yang lama!', 'error');
            return;
        }

        current.password = newPw;
        saveUsers(users);
        showToast('Password berhasil diubah!', 'success');

        document.getElementById('oldPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    });
}

document.addEventListener('DOMContentLoaded', init);
