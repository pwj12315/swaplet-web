const uid = getUserId();

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('itemsList');
  showLoading();
  const { data, error } = await supabase.from('items').select('*')
    .eq('user_id', uid).order('created_at', { ascending: false });
  hideLoading();

  if (error || !data || !data.length) {
    container.innerHTML = '<div class="empty-state">暂无物品<div class="sub">去发布你的第一个物品吧</div></div>';
    return;
  }

  container.innerHTML = data.map(item => {
    const img = item.images && item.images.length ? item.images[0] : 'images/placeholder.png';
    const statusLabel = item.status === 'available' ? '展示中' : '已下架';
    const statusClass = item.status === 'available' ? 'status-available' : 'status-delisted';
    return `
      <div class="my-item" onclick="location.href='detail.html?id=${item.id}'">
        <img src="${img}" />
        <div class="info">
          <div class="name">${escapeHtml(item.title)}</div>
          <div class="meta">${item.category} · ${formatDate(item.created_at)}</div>
        </div>
        <span class="status-tag ${statusClass}">${statusLabel}</span>
      </div>`;
  }).join('');
});
