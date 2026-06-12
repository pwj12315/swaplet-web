// Supabase 客户端初始化
// 注册后替换下方的 URL 和 anon key
const SUPABASE_URL = https://oxivbptycjbrekzvhyag.supabase.co/rest/v1/;
const SUPABASE_ANON_KEY = sb_publishable_0aT3xKBSfaSi6SK9HB87-g_8gctnzAy;

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 用户身份：localStorage 中存储匿名 ID 和昵称
function getUserId() {
  let uid = localStorage.getItem('uid');
  if (!uid) {
    uid = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    localStorage.setItem('uid', uid);
  }
  return uid;
}

function getNickname() {
  return localStorage.getItem('nickname') || '';
}

function setNickname(name) {
  localStorage.setItem('nickname', name);
}
