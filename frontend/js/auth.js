// === ЛОГИКА АВТОРИЗАЦИИ ===
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    const userErr = document.getElementById('loginUsernameError');
    const passErr = document.getElementById('loginPasswordError');
    const globalErr = document.getElementById('loginGlobalError');

    userErr.textContent = '';
    passErr.textContent = '';
    globalErr.textContent = '';

    let isValid = true;

    // ФЛК Логина по ТЗ
    if (!username) {
      userErr.textContent = 'Поле не может быть пустым';
      isValid = false;
    } else if (!/^[a-zA-Z0-9]+$/.test(username)) {
      userErr.textContent = 'Неправильный логин. Может состоять только из латинских букв и цифр, без спецсимволов';
      isValid = false;
    } else if (username.length < 3 || username.length > 20) {
      userErr.textContent = 'Неправильный логин. Может быть не менее 3 и не более 20 символов';
      isValid = false;
    }

    // ФЛК Пароля по ТЗ
    if (!password) {
      passErr.textContent = 'Поле не может быть пустым';
      isValid = false;
    }

    if (!isValid) return;

    const res = await apiRequest('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (res && res.ok && res.data?.token) {
      localStorage.setItem('token', res.data.token);
      window.location.href = 'blog.html';
    } else if (res && res.status === 401) {
      globalErr.textContent = 'Проверьте логин и пароль';
    } else {
      globalErr.textContent = 'Ошибка. Попробуйте еще раз позже';
    }
  });
}

// === ЛОГИКА РЕГИСТРАЦИИ ===
const regForm = document.getElementById('regForm');
if (regForm) {
  const imageInput = document.getElementById('regImage');
  const avatarPreview = document.getElementById('avatarPreview');

  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        avatarPreview.innerHTML = `<img src="${e.target.result}" alt="Avatar">`;
      };
      reader.readAsDataURL(file);
    }
  });

  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fields = {
      username: document.getElementById('regUsername').value.trim(),
      phone: document.getElementById('regPhone').value.trim(),
      password: document.getElementById('regPassword').value,
      passwordConfirm: document.getElementById('regPasswordConfirm').value,
      firstName: document.getElementById('regFirstName').value.trim(),
      lastName: document.getElementById('regLastName').value.trim(),
      birthDay: document.getElementById('regBirthDay').value,
    };

    const errors = {
      username: document.getElementById('regUsernameError'),
      phone: document.getElementById('regPhoneError'),
      password: document.getElementById('regPasswordError'),
      passwordConfirm: document.getElementById('regPasswordConfirmError'),
      firstName: document.getElementById('regFirstNameError'),
      lastName: document.getElementById('regLastNameError'),
      birthDay: document.getElementById('regBirthDayError'),
      global: document.getElementById('regGlobalError'),
    };

    Object.values(errors).forEach((el) => (el.textContent = ''));
    let isValid = true;

    // 1. Проверка на пустоту
    ['username', 'phone', 'password', 'passwordConfirm', 'firstName', 'lastName', 'birthDay'].forEach((key) => {
      if (!fields[key]) {
        errors[key].textContent = 'Это значение не должно быть пустым';
        isValid = false;
      }
    });

    // 2. Длина 3-20 для firstName, lastName, username
    ['firstName', 'lastName', 'username'].forEach((key) => {
      if (fields[key] && (fields[key].length < 3 || fields[key].length > 20)) {
        errors[key].textContent = 'Значение не должно быть менее 3 и более 20 символов';
        isValid = false;
      }
    });

    // 3. Возраст от 18 до 100 лет
    if (fields.birthDay) {
      const birthDate = new Date(fields.birthDay);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (isNaN(age) || age < 18 || age > 100) {
        errors.birthDay.textContent = 'Укажите верную дату рождения';
        isValid = false;
      }
    }

    // 4. Телефон: 12 символов, + в начале и 11 цифр
    if (fields.phone && !/^\+\d{11}$/.test(fields.phone)) {
      errors.phone.textContent = 'Укажите верный номер телефона';
      isValid = false;
    }

    // 5. Пароль: 8-12 символов, латиница в разном регистре, цифра, спецсимвол
    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,12}$/;
    if (fields.password && !passRegex.test(fields.password)) {
      errors.password.textContent = 'Пароль от 8 до 12 символов, обязательно буква латиницы, цифра, спецсимвол, буквы в разном регистре';
      isValid = false;
    }

    if (fields.password && fields.passwordConfirm && fields.password !== fields.passwordConfirm) {
      errors.passwordConfirm.textContent = 'Пароли не совпадают';
      isValid = false;
    }

    if (!isValid) return;

    const formData = new FormData();
    if (imageInput.files[0]) {
      formData.append('image', imageInput.files[0]);
    }
    formData.append('firstName', fields.firstName);
    formData.append('lastName', fields.lastName);
    formData.append('username', fields.username);
    formData.append('phone', fields.phone);
    formData.append('birthDay', fields.birthDay);
    formData.append('password', fields.password);

    const res = await apiRequest('/api/registration', {
      method: 'POST',
      body: formData,
    });

    if (res && res.ok) {
      window.location.href = 'index.html';
    } else if (res && res.status === 400 && Array.isArray(res.data?.message)) {
      res.data.message.forEach((errObj) => {
        if (errors[errObj.path]) {
          errors[errObj.path].textContent = errObj.message;
        } else {
          errors.global.textContent = errObj.message;
        }
      });
    } else {
      errors.global.textContent = 'Ошибка при регистрации. Попробуйте позже';
    }
  });
}

