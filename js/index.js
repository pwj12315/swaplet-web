// 首页逻辑
let page = 1;
let loading = false;
let noMore = false;
let allItems = [];
const PAGE_SIZE = 20;

document.addEventListener('DOMContentLoaded', () => {
  loadItems();
  document.getElementById('categoryFilter').addEventListener('change', resetAndLoad);
  document.getElementById('sortFilter').addEventListener('change', resetAndLoad);
  window.addEventListener('scroll', onScroll);
});

function resetAndLoad() {
  page = 1; noMore = false; allItems = [];
  document.getElementById('leftCol').innerHTML = '';
  document.getElementById('rightCol').innerHTML = '';
  loadItems();
}

async function loadItems() {
  if (loading || noMore) return;
  loading = true;
  document.getElementById('loadingMore').style.display = 'block';

  const category = document.getElementById('categoryFilter').value;
  const sort = document.getElementById('sortFilter').value;

  let query = supabase.from('items').select('*').eq('status', 'available');
  if (category) query = query.eq('category', category);
  if (sort === 'time') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  document.getElementById('loadingMore').style.display = 'none';
  loading = false;

  if (error) { showToast('加载失败'); return; }

  if (data.length < PAGE_SIZE) {
    noMore = true;
    document.getElementById('noMore').style.display = 'block';
  }

  allItems = [...allItems, ...data];
  page++;
  renderItems(allItems);
}

function renderItems(items) {
  const { left, right } = splitToColumns(items);
  document.getElementById('leftCol').innerHTML = left.map(itemCard).join('');
  document.getElementById('rightCol').innerHTML = right.map(itemCard).join('');
}

function itemCard(item) {
  const img = item.images && item.images.length ? item.images[0] : 'images/placeholder.png';
  return `
    <div class="item-card" onclick="location.href='detail.html?id=${item.id}'">
      <img src="${img}" alt="${item.title}" loading="lazy" />
      <div class="info">
        <div class="title">${escapeHtml(item.title)}</div>
        <div class="tags">
          <span class="tag">${item.category}</span>
          <span class="tag" style="background:#e8f5e9;color:#07c160">${item.condition}</span>
        </div>
        <div class="location">
          <span>${escapeHtml(item.location_address || '')}</span>
          <span>${formatDate(item.created_at)}</span>
        </div>
      </div>
    </div>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function onScroll() {
  const scrollTop = window.scrollY;
  const windowHeight = window.innerHeight;
  const docHeight = document.documentElement.scrollHeight;
  if (scrollTop + windowHeight >= docHeight - 200) {
    loadItems();
  }
}
