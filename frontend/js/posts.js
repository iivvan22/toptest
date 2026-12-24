const PLACEHOLDER_IMG = 'assets/placeholder.png';

// Проверка авторизации на защищенных страницах
if (!localStorage.getItem('token')) {
  window.location.href = 'index.html';
}

// === 1. ЛЕНТА ПОСТОВ (blog.html) ===
const postsGrid = document.getElementById('postsGrid');
if (postsGrid) {
  (async () => {
    const res = await apiRequest('/api/posts', { method: 'GET' });
    const msgEl = document.getElementById('blogMessage');

    if (!res || !res.ok || !Array.isArray(res.data)) {
      msgEl.textContent = 'Не удалось загрузить посты';
      return;
    }

    if (res.data.length === 0) {
      msgEl.textContent = 'Постов пока нет. Создайте первый!';
      return;
    }

    // Сортировка: последние созданные посты в начале списка
    const sortedPosts = [...res.data].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    postsGrid.innerHTML = sortedPosts
      .map((post) => {
        const imgUrl = post.mainImage?.cdnUrl || PLACEHOLDER_IMG;
        return `
          <div class="post-card" onclick="window.location.href='post.html?id=${post.id}'">
            <div class="post-card-header">${escapeHtml(post.title)}</div>
            <img class="post-card-img" src="${imgUrl}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="Post image">
          </div>
        `;
      })
      .join('');
  })();
}

// === 2. СОЗДАНИЕ ПОСТА (create.html) ===
const createPostForm = document.getElementById('createPostForm');
if (createPostForm) {
  const titleInput = document.getElementById('postTitle');
  const descInput = document.getElementById('postDescription');
  const contentInput = document.getElementById('postContent');
  const imageInput = document.getElementById('postImageInput');
  const dropZone = document.getElementById('dropZone');

  const titleErr = document.getElementById('titleError');
  const descErr = document.getElementById('descError');
  const contentErr = document.getElementById('contentError');
  const imageErr = document.getElementById('imageError');
  const saveErr = document.getElementById('saveError');

  let selectedFile = null;

  // Контроль длины и обрезка вставленного текста по ТЗ
  function attachLimitHandler(input, errorEl, maxLen) {
    input.addEventListener('input', () => {
      if (input.value.length > maxLen) {
        input.value = input.value.slice(0, maxLen);
        errorEl.textContent = `${maxLen} символов максимум`;
      } else {
        errorEl.textContent = '';
      }
    });
  }

  attachLimitHandler(titleInput, titleErr, 40);
  attachLimitHandler(descInput, descErr, 100);
  attachLimitHandler(contentInput, contentErr, 1000);

  // Валидация и превью файла
  function handleFile(file) {
    imageErr.textContent = '';
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      imageErr.textContent = 'Только jpg, jpeg, png';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      imageErr.textContent = 'Максимальный размер 2Mb';
      return;
    }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      dropZone.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
    };
    reader.readAsDataURL(file);
  }

  imageInput.addEventListener('change', () => handleFile(imageInput.files[0]));

  // Drag & Drop
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  // Отправка формы
  createPostForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveErr.textContent = '';

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const content = contentInput.value.trim();

    if (!title || !description || !content) {
      saveErr.textContent = 'Невозможно создать пустой пост';
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('content', content);
    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    const res = await apiRequest('/api/createPost', {
      method: 'POST',
      body: formData,
    });

    if (res && res.ok && res.data?.item?.id) {
      window.location.href = `post.html?id=${res.data.item.id}`;
    } else {
      saveErr.textContent = res?.data?.message || 'Ошибка при создании поста';
    }
  });
}

// === 3. СТРАНИЦА ПОСТА (post.html) ===
const viewPostTitle = document.getElementById('viewPostTitle');
if (viewPostTitle) {
  (async () => {
    const postId = new URLSearchParams(window.location.search).get('id');
    if (!postId) {
      viewPostTitle.textContent = 'Пост не найден';
      return;
    }

    const res = await apiRequest(`/api/posts/${postId}`, { method: 'GET' });

    if (!res || !res.ok || !res.data) {
      viewPostTitle.textContent = res?.data?.message || 'Такого поста не существует';
      return;
    }

    const post = res.data;
    viewPostTitle.textContent = post.title;
    document.getElementById('viewPostDate').textContent = new Date(post.createdAt).toLocaleString('ru-RU');
    document.getElementById('viewPostDesc').textContent = post.description;
    document.getElementById('viewPostContent').textContent = post.content;

    const imgUrl = post.mainImage?.cdnUrl || PLACEHOLDER_IMG;
    document.getElementById('viewImageStage').innerHTML = `
      <img src="${imgUrl}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="Post image">
    `;
  })();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

