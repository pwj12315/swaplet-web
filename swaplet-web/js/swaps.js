const uid = getUserId();
let allSwaps = [];
let currentTab = 'all';

document.addEventListener('DOMContentLoaded', loadSwaps);

async function loadSwaps() {
  const container = document.getElementById('swapsList');
  showLoading();
  const { data, error } = await supabase.from('swaps').select('*')
    .or(`from_user.eq.${uid},to_user.eq.${uid}`)
    .order('created_at', { ascending: false });
  hideLoading();

  if (error || !data || !data.length) {
    container.innerHTML = '<div class="empty-state">暂无交换记录</div>';
    return;
  }
  allSwaps = data;
  renderByTab();
}

function switchTab(tab, el) {
  currentTab = tab;
  document.querySelectorAll('.tabs span').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
  renderByTab();
}

function renderByTab() {
  const filtered = currentTab === 'all' ? allSwaps : allSwaps.filter(s => s.status === currentTab);
  const container = document.getElementById('swapsList');
  if (!filtered.length) {
    container.innerHTML = '<div class="empty-state">暂无记录</div>';
    return;
  }
  container.innerHTML = filtered.map(s => {
    const isFrom = s.from_user === uid;
    const statusMap = { pending: 's-pending', accepted: 's-accepted', rejected: 's-rejected', completed: 's-completed' };
    const statusTextMap = { pending: '待确认', accepted: '进行中', rejected: '已拒绝', completed: '已完成' };
    return `
      <div class="swap-item" onclick="location.href='chat.html?swap_id=${s.id}'">
        <div class="info">
          <div class="title">${escapeHtml(s.from_item_title || '物品')} ⇄ ${escapeHtml(s.to_item_title || '物品')}</div>
          <div class="meta">${isFrom ? '我发起的' : '对方发起的'} · ${formatDate(s.created_at)}</div>
        </div>
        <span class="status ${statusMap[s.status] || ''}">${statusTextMap[s.status] || s.status}</span>
      </div>`;
  }).join('');
}
