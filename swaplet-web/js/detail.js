let currentItem = null;
const itemId = getParam('id');

document.addEventListener('DOMContentLoaded', async () => {
  if (!itemId) { document.getElementById('detailContent').innerHTML = '<div class="empty-state">物品不存在</div>'; return; }
  showLoading();
  const { data, error } = await supabase.from('items').select('*').eq('id', itemId).single();
  hideLoading();
  if (error || !data) {
    document.getElementById('detailContent').innerHTML = '<div class="empty-state">物品不存在或已下架</div>';
    return;
  }
  currentItem = data;
  renderDetail(data);
  loadOtherItems(data.user_id, data.id);
});

function renderDetail(item) {
  const imgs = (item.images && item.images.length)
    ? item.images.map(i => `<img src="${i}" />`).join('')
    : '<img src="images/placeholder.png" />';

  const isOwner = item.user_id === getUserId();

  document.getElementById('detailContent').innerHTML = `
    <div class="image-swipe">${imgs}</div>
    <div class="detail-info">
      <div class="detail-title">${escapeHtml(item.title)}</div>
      <div class="detail-tags">
        <span class="tag">${item.category}</span>
        <span class="tag" style="background:#e8f5e9;color:#07c160">${item.condition}</span>
      </div>
      ${item.description ? `<div class="detail-desc">${escapeHtml(item.description)}</div>` : ''}
      ${item.want ? `<div class="detail-want"><span class="label">想换：</span>${escapeHtml(item.want)}</div>` : ''}
      <div class="detail-meta">
        <span>📍 ${escapeHtml(item.location_address || '未设置')}</span>
        <span>🕐 ${formatDate(item.created_at)}</span>
        <span>👁 ${item.view_count || 0} 次浏览</span>
      </div>
      <div class="user-info">
        <div class="avatar">${(item.nickname || '匿')[0]}</div>
        <div class="name">${escapeHtml(item.nickname || '匿名用户')}</div>
      </div>
      ${!isOwner ? `<button class="btn-primary swap-btn" onclick="openSwapModal()">我想交换</button>` : ''}
      ${isOwner ? `<button class="btn-outline swap-btn" onclick="delistItem()">下架物品</button>` : ''}
    </div>
    <div class="other-items">
      <div class="title">TA的其他物品</div>
      <div id="otherItems" class="waterfall">
        <div class="col" id="otherLeft"></div>
        <div class="col" id="otherRight"></div>
      </div>
    </div>
  `;
}

async function loadOtherItems(userId, excludeId) {
  const { data } = await supabase.from('items').select('*')
    .eq('user_id', userId).eq('status', 'available').neq('id', excludeId).limit(6);
  if (data && data.length) {
    const { left, right } = splitToColumns(data);
    document.getElementById('otherLeft').innerHTML = left.map(itemCard).join('');
    document.getElementById('otherRight').innerHTML = right.map(itemCard).join('');
  }
}

function openSwapModal() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-sheet">
      <h3>发起交换</h3>
      <p style="font-size:13px;color:#666;margin-bottom:12px;">选中你要用来交换的物品（你的物品）</p>
      <div id="myItemsList" style="max-height:240px;overflow-y:auto;"></div>
      <input class="form-input" id="swapMsgInput" placeholder="写一句交换理由..." style="margin-top:12px;" maxlength="100" />
      <div style="display:flex;gap:8px;margin-top:16px;">
        <button class="btn-outline" onclick="this.closest('.modal-overlay').remove()">取消</button>
        <button class="btn-primary" style="flex:2;" onclick="confirmSwap('${currentItem.id}')">确认交换</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  loadMyItems();
}

async function loadMyItems() {
  const uid = getUserId();
  const { data } = await supabase.from('items').select('*')
    .eq('user_id', uid).eq('status', 'available').limit(20);
  const container = document.getElementById('myItemsList');
  if (!data || !data.length) {
    container.innerHTML = '<p style="color:#999;font-size:13px;text-align:center;padding:20px;">你还没有发布物品，先去发布吧</p>';
    return;
  }
  container.innerHTML = data.map(it => `
    <label style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #f5f5f5;">
      <input type="radio" name="myItem" value="${it.id}" style="accent-color:#07c160;" />
      <img src="${(it.images&&it.images[0])||'images/placeholder.png'}" style="width:44px;height:44px;border-radius:6px;object-fit:cover;" />
      <span style="font-size:13px;">${escapeHtml(it.title)}</span>
    </label>`).join('');
}

async function confirmSwap(targetItemId) {
  const selected = document.querySelector('input[name="myItem"]:checked');
  if (!selected) { showToast('请选择你要换的物品'); return; }
  const msg = document.getElementById('swapMsgInput').value.trim() || '你好，我想和你交换物品～';

  showLoading('发送中...');
  const uid = getUserId();
  const nickname = getNickname() || '匿名用户';

  const { error } = await supabase.from('swaps').insert({
    from_user: uid,
    from_nickname: nickname,
    to_user: currentItem.user_id,
    to_nickname: currentItem.nickname,
    from_item_id: selected.value,
    to_item_id: targetItemId,
    from_item_title: document.querySelector(`input[value="${selected.value}"]`).closest('label').querySelector('span').textContent,
    to_item_title: currentItem.title,
    message: msg,
    status: 'pending',
    created_at: new Date().toISOString()
  });

  hideLoading();
  if (error) { showToast('发送失败'); return; }
  document.querySelector('.modal-overlay').remove();
  showToast('交换请求已发送');
}

async function delistItem() {
  if (!confirm('确定下架该物品？')) return;
  const { error } = await supabase.from('items').update({ status: 'delisted' }).eq('id', itemId);
  if (error) { showToast('操作失败'); return; }
  showToast('已下架');
  setTimeout(() => { window.location.href = 'mine.html'; }, 1000);
}
