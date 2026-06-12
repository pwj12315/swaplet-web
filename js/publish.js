let selectedFiles = [];
let selectedCondition = '';

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.cond-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.cond-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      selectedCondition = this.dataset.val;
    });
  });
});

function chooseImages() {
  document.getElementById('fileInput').click();
}

function handleFiles(e) {
  const files = Array.from(e.target.files);
  const remain = 9 - selectedFiles.length;
  const toAdd = files.slice(0, remain);
  selectedFiles = [...selectedFiles, ...toAdd];
  renderImages();
  e.target.value = '';
}

function renderImages() {
  const grid = document.getElementById('imageGrid');
  grid.innerHTML = '';
  selectedFiles.forEach((file, i) => {
    const url = URL.createObjectURL(file);
    const wrap = document.createElement('div');
    wrap.className = 'img-cell-wrap';
    wrap.innerHTML = `<img class="img-cell" src="${url}" /><span class="del" data-idx="${i}">×</span>`;
    wrap.querySelector('.del').addEventListener('click', () => {
      selectedFiles.splice(i, 1);
      renderImages();
    });
    grid.appendChild(wrap);
  });
  if (selectedFiles.length < 9) {
    const add = document.createElement('div');
    add.className = 'add-img';
    add.innerHTML = '+<span>添加图片</span>';
    add.addEventListener('click', chooseImages);
    grid.appendChild(add);
  }
}

function autoLocate() {
  if (!navigator.geolocation) { showToast('浏览器不支持定位'); return; }
  showLoading('定位中...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      hideLoading();
      document.getElementById('locationInput').value =
        `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
    },
    err => {
      hideLoading();
      showToast('定位失败，请手动输入地址');
    },
    { timeout: 10000, enableHighAccuracy: false }
  );
}

async function submit() {
  const title = document.getElementById('titleInput').value.trim();
  const category = document.getElementById('categorySelect').value;
  const desc = document.getElementById('descInput').value.trim();
  const want = document.getElementById('wantInput').value.trim();
  const location = document.getElementById('locationInput').value.trim();

  if (!selectedFiles.length) { showToast('请上传至少一张图片'); return; }
  if (!title) { showToast('请输入物品名称'); return; }
  if (!category) { showToast('请选择分类'); return; }
  if (!selectedCondition) { showToast('请选择新旧程度'); return; }
  if (!location) { showToast('请输入面交位置'); return; }

  showLoading('发布中...');
  document.getElementById('submitBtn').disabled = true;

  try {
    const imageUrls = [];
    for (const file of selectedFiles) {
      const url = await uploadImage(file);
      imageUrls.push(url);
    }

    const userId = getUserId();
    const nickname = getNickname() || '匿名用户';

    const { error } = await supabase.from('items').insert({
      user_id: userId,
      nickname: nickname,
      title,
      category,
      condition: selectedCondition,
      description: desc,
      want,
      images: imageUrls,
      location_address: location,
      status: 'available',
      created_at: new Date().toISOString()
    });

    if (error) throw error;

    hideLoading();
    showToast('发布成功');
    setTimeout(() => { window.location.href = 'index.html'; }, 1000);
  } catch (err) {
    hideLoading();
    document.getElementById('submitBtn').disabled = false;
    console.error(err);
    showToast('发布失败，请重试');
  }
}
