// 工具函数
function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diff = now - d;
  if (diff < 86400000) {
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  }
  return `${d.getMonth()+1}/${d.getDate()}`;
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function showToast(msg, icon = 'none') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

function showLoading(msg = '加载中...') {
  const el = document.createElement('div');
  el.className = 'loading-overlay';
  el.innerHTML = `<div class="loading-spinner"></div><p>${msg}</p>`;
  el.id = 'loading-overlay';
  document.body.appendChild(el);
}

function hideLoading() {
  const el = document.getElementById('loading-overlay');
  if (el) el.remove();
}

// 获取 URL 参数
function getParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

// 图片上传到 Supabase Storage
async function uploadImage(file) {
  const userId = getUserId();
  const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { data, error } = await supabase.storage
    .from('item-images')
    .upload(fileName, file, { contentType: 'image/jpeg' });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from('item-images').getPublicUrl(fileName);
  return urlData.publicUrl;
}

// 瀑布流分列算法
function splitToColumns(items) {
  const left = [], right = [];
  let lh = 0, rh = 0;
  items.forEach(item => {
    const est = (item.images && item.images.length > 1) ? 350 : 260;
    if (lh <= rh) { left.push(item); lh += est; }
    else { right.push(item); rh += est; }
  });
  return { left, right };
}
