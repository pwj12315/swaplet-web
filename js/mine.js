document.addEventListener('DOMContentLoaded', () => {
  renderProfile();
});

function renderProfile() {
  const name = getNickname() || '匿名用户';
  document.getElementById('nicknameDisplay').textContent = name;
  document.getElementById('avatarLetter').textContent = name[0];
}

function editNickname() {
  const current = getNickname() || '';
  const name = prompt('请输入昵称（最多10个字）', current);
  if (name !== null && name.trim()) {
    setNickname(name.trim().slice(0, 10));
    renderProfile();
    showToast('昵称已更新');
  }
}
