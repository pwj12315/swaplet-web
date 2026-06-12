// 聊天页：实时消息 + 交换确认
const swapId = getParam('swap_id');
const uid = getUserId();
let swapData = null;
let peerId = null;
let messagesChannel = null;

document.addEventListener('DOMContentLoaded', async () => {
  if (!swapId) { showToast('参数错误'); return; }
  showLoading();
  const { data, error } = await supabase.from('swaps').select('*').eq('id', swapId).single();
  hideLoading();
  if (error || !data) { showToast('交换不存在'); return; }
  swapData = data;
  peerId = data.from_user === uid ? data.to_user : data.from_user;
  document.getElementById('chatTitle').textContent = peerId === data.to_user ? (data.to_nickname || '对方') : (data.from_nickname || '对方');

  loadMessages();
  subscribeMessages();
});

async function loadMessages() {
  const { data } = await supabase.from('swap_messages').select('*')
    .eq('swap_id', swapId).order('created_at', { ascending: true });
  renderMessages(data || []);
}

function subscribeMessages() {
  messagesChannel = supabase
    .channel(`swap_${swapId}`)
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'swap_messages', filter: `swap_id=eq.${swapId}` },
      (payload) => {
        appendMessage(payload.new);
      })
    .subscribe();
}

function renderMessages(msgs) {
  const area = document.getElementById('chatArea');
  let html = '';

  // 交换卡片
  html += `
    <div class="swap-card">
      <div><strong>${escapeHtml(swapData.from_item_title || '物品')}</strong> ⇄ <strong>${escapeHtml(swapData.to_item_title || '物品')}</strong></div>
      <div style="color:#666;margin-top:4px;">状态：${statusText(swapData.status)}</div>
      ${swapData.status === 'pending' && swapData.to_user === uid ? `
        <div class="swap-actions">
          <button class="btn-accept" onclick="handleSwap('accepted')">接受交换</button>
          <button class="btn-reject" onclick="handleSwap('rejected')">拒绝</button>
        </div>` : ''}
      ${swapData.message ? `<div style="color:#999;font-size:12px;margin-top:6px;">理由：${escapeHtml(swapData.message)}</div>` : ''}
    </div>`;

  msgs.forEach(m => { html += messageHtml(m); });
  area.innerHTML = html;
  scrollBottom();
}

function messageHtml(m) {
  const isMe = m.sender_id === uid;
  return `<div class="chat-msg ${isMe ? 'me' : 'other'}">${escapeHtml(m.content)}<div style="font-size:10px;opacity:0.6;margin-top:4px;">${formatTime(m.created_at)}</div></div>`;
}

function appendMessage(m) {
  document.getElementById('chatArea').insertAdjacentHTML('beforeend', messageHtml(m));
  scrollBottom();
}

async function sendMsg() {
  const input = document.getElementById('msgInput');
  const content = input.value.trim();
  if (!content) return;
  input.value = '';

  const { error } = await supabase.from('swap_messages').insert({
    swap_id: swapId,
    sender_id: uid,
    content,
    created_at: new Date().toISOString()
  });
  if (error) { showToast('发送失败'); }
}

async function handleSwap(action) {
  showLoading();
  const { error } = await supabase.from('swaps').update({
    status: action,
    updated_at: new Date().toISOString()
  }).eq('id', swapId);
  hideLoading();
  if (error) { showToast('操作失败'); return; }
  showToast(action === 'accepted' ? '已接受交换' : '已拒绝');
  // 插入系统消息
  await supabase.from('swap_messages').insert({
    swap_id: swapId,
    sender_id: uid,
    content: action === 'accepted' ? '已接受交换请求，双方可私聊协商面交细节' : '已拒绝交换请求',
    created_at: new Date().toISOString()
  });
  location.reload();
}

function scrollBottom() {
  setTimeout(() => {
    document.getElementById('chatArea').scrollIntoView({ block: 'end' });
  }, 100);
}

function statusText(s) {
  const map = { pending: '待确认', accepted: '已接受', rejected: '已拒绝', completed: '已完成' };
  return map[s] || s;
}

// 离开页面时取消订阅
window.addEventListener('beforeunload', () => {
  if (messagesChannel) supabase.removeChannel(messagesChannel);
});
