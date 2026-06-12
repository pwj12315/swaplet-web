// 消息列表页：显示与我相关的所有交换请求对话
const uid = getUserId();

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('msgList');
  showLoading();

  // 查出所有涉及我的 swaps
  const { data, error } = await supabase.from('swaps').select('*')
    .or(`from_user.eq.${uid},to_user.eq.${uid}`)
    .order('created_at', { ascending: false });

  hideLoading();

  if (error || !data || !data.length) {
    container.innerHTML = '<div class="empty-state">暂无消息<div class="sub">有人发起交换时会显示在这里</div></div>';
    return;
  }

  // 按对话对方去重，取最新一条
  const conversations = {};
  data.forEach(s => {
    const peer = s.from_user === uid ? s.to_user : s.from_user;
    const peerName = s.from_user === uid ? s.to_nickname : s.from_nickname;
    if (!conversations[peer] || s.created_at > conversations[peer].created_at) {
      conversations[peer] = { ...s, peer, peerName };
    }
  });

  const list = Object.values(conversations).sort((a, b) =>
    new Date(b.created_at) - new Date(a.created_at)
  );

  container.innerHTML = list.map(c => `
    <div class="msg-item" onclick="location.href='chat.html?swap_id=${c.id}'">
      <div class="msg-avatar">${(c.peerName || '匿')[0]}</div>
      <div class="msg-body">
        <div class="msg-name">${escapeHtml(c.peerName || '匿名用户')}</div>
        <div class="msg-preview">${c.message || '交换请求'}</div>
      </div>
      <div class="msg-right">
        <div class="msg-time">${formatTime(c.created_at)}</div>
        ${c.status === 'pending' && c.to_user === uid ? '<div class="msg-badge">待处理</div>' : ''}
      </div>
    </div>`).join('');
});
