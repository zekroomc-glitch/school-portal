import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, collection, addDoc,
  query, orderBy, onSnapshot, serverTimestamp, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const OWNER_EMAIL = "YOUR_GMAIL@gmail.com";

const firebaseConfig = {
  apiKey: "AIzaSyARQeeDm2GtvttPsZnEdWWY5A8MFwiWzRU",
  authDomain: "school-portal-662a0.firebaseapp.com",
  projectId: "school-portal-662a0",
  storageBucket: "school-portal-662a0.firebasestorage.app",
  messagingSenderId: "645092602167",
  appId: "1:645092602167:web:359db1d0f438e3152caab2",
  measurementId: "G-E6CTE7E8N0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const LANGUAGES = {
  ar: {
    dir: "rtl", label: "العربية",
    portalTitle: "متوسطتنا الرقمية",
    portalSubtitle: "المنصة الرسمية للأخبار، الفروض والاختبارات، الأعضاء، والقوانين.",
    loginGoogle: "الدخول عبر Google",
    navNews: "الأخبار", navAssignments: "الفروض والاختبارات", navMembers: "الأعضاء",
    navRules: "القوانين", navAccount: "الحساب", navStaff: "المشرفين",
    toggleTheme: "تبديل المظهر", logout: "خروج", publish: "نشر",
    consoleTitle: "لوحة أوامر المشرفين (OWNER / ALPH)", runCmd: "تنفيذ",
    postTitlePh: "عنوان المنشور...", postBodyPh: "اكتب محتوى المنشور...",
    noPosts: "لا توجد منشورات في هذا القسم بعد.",
    noStaff: "لا يوجد مشرفون برتبة OWNER أو ALPH حالياً.",
    accountTitle: "إعدادات الحساب والمظهر",
    nameLabel: "الاسم", photoLabel: "الصورة الشخصية (رفع من الجهاز أو رابط)",
    langLabel: "اللغة والاتجاه", colorLabel: "اللون الثانوي (كل الألوان)",
    saveAccount: "حفظ التغييرات", savedMsg: "تم حفظ التغييرات بنجاح!",
    rulesTitle: "قوانين المنصة (100 بند)"
  },
  fr: {
    dir: "ltr", label: "Français",
    portalTitle: "Portail Scolaire Numérique",
    portalSubtitle: "Plateforme officielle pour actualités, devoirs, membres et règles.",
    loginGoogle: "Connexion avec Google",
    navNews: "Actualités", navAssignments: "Devoirs & Examens", navMembers: "Membres",
    navRules: "Règles", navAccount: "Compte", navStaff: "Modérateurs",
    toggleTheme: "Changer le thème", logout: "Déconnexion", publish: "Publier",
    consoleTitle: "Console Admin (OWNER / ALPH)", runCmd: "Exécuter",
    postTitlePh: "Titre de la publication...", postBodyPh: "Écrire le contenu...",
    noPosts: "Aucune publication dans cette section.",
    noStaff: "Aucun modérateur OWNER ou ALPH.",
    accountTitle: "Paramètres du compte et de l'apparence",
    nameLabel: "Nom", photoLabel: "Photo de profil (fichier ou URL)",
    langLabel: "Langue et direction", colorLabel: "Couleur secondaire",
    saveAccount: "Enregistrer", savedMsg: "Modifications enregistrées !",
    rulesTitle: "Règles de la plateforme (100 articles)"
  },
  en: {
    dir: "ltr", label: "English",
    portalTitle: "Digital School Portal",
    portalSubtitle: "Official hub for news, assignments, members, and rules.",
    loginGoogle: "Sign in with Google",
    navNews: "News", navAssignments: "Assignments", navMembers: "Members",
    navRules: "Rules", navAccount: "Account", navStaff: "Staff",
    toggleTheme: "Toggle Theme", logout: "Logout", publish: "Publish",
    consoleTitle: "Staff Console (OWNER / ALPH)", runCmd: "Run",
    postTitlePh: "Post title...", postBodyPh: "Write post content...",
    noPosts: "No posts in this section yet.",
    noStaff: "No OWNER or ALPH staff found.",
    accountTitle: "Account & Appearance Settings",
    nameLabel: "Name", photoLabel: "Profile Picture (upload or URL)",
    langLabel: "Language & Direction", colorLabel: "Secondary Color",
    saveAccount: "Save Changes", savedMsg: "Changes saved!",
    rulesTitle: "Platform Rules (100 items)"
  },
  ko: {
    dir: "ltr", label: "한국어",
    portalTitle: "디지털 학교 포털",
    portalSubtitle: "공지, 과제, 회원, 규칙을 위한 공식 공간입니다.",
    loginGoogle: "Google로 로그인",
    navNews: "소식", navAssignments: "과제 및 시험", navMembers: "회원",
    navRules: "규칙", navAccount: "계정", navStaff: "운영진",
    toggleTheme: "테마 전환", logout: "로그아웃", publish: "게시",
    consoleTitle: "운영진 콘솔 (OWNER / ALPH)", runCmd: "실행",
    postTitlePh: "게시글 제목...", postBodyPh: "내용을 입력하세요...",
    noPosts: "이 섹션에 게시글이 없습니다.",
    noStaff: "OWNER 또는 ALPH 운영진이 없습니다.",
    accountTitle: "계정 및 외관 설정",
    nameLabel: "이름", photoLabel: "프로필 사진 (파일 또는 URL)",
    langLabel: "언어 및 방향", colorLabel: "보조 색상",
    saveAccount: "변경 사항 저장", savedMsg: "저장되었습니다!",
    rulesTitle: "플랫폼 규칙 (100개 항목)"
  },
  zh: {
    dir: "ltr", label: "中文",
    portalTitle: "数字校园门户",
    portalSubtitle: "新闻、作业、成员与规则的官方平台。",
    loginGoogle: "使用 Google 登录",
    navNews: "新闻", navAssignments: "作业与考试", navMembers: "成员",
    navRules: "规则", navAccount: "账号", navStaff: "管理员",
    toggleTheme: "切换主题", logout: "退出", publish: "发布",
    consoleTitle: "管理员控制台 (OWNER / ALPH)", runCmd: "执行",
    postTitlePh: "帖子标题...", postBodyPh: "输入帖子内容...",
    noPosts: "该栏目暂无帖子。",
    noStaff: "暂无 OWNER 或 ALPH 管理员。",
    accountTitle: "账号与外观设置",
    nameLabel: "名称", photoLabel: "头像（上传或链接）",
    langLabel: "语言与方向", colorLabel: "次要颜色",
    saveAccount: "保存更改", savedMsg: "已保存！",
    rulesTitle: "平台规则（100条）"
  },
  ja: {
    dir: "ltr", label: "日本語",
    portalTitle: "デジタル学園ポータル",
    portalSubtitle: "ニュース、課題、メンバー、ルールの公式ハブです。",
    loginGoogle: "Googleでログイン",
    navNews: "ニュース", navAssignments: "課題・テスト", navMembers: "メンバー",
    navRules: "ルール", navAccount: "アカウント", navStaff: "運営陣",
    toggleTheme: "テーマ切替", logout: "ログアウト", publish: "投稿",
    consoleTitle: "運営コンソール (OWNER / ALPH)", runCmd: "実行",
    postTitlePh: "投稿タイトル...", postBodyPh: "本文を入力...",
    noPosts: "このセクションにはまだ投稿がありません。",
    noStaff: "OWNER または ALPH の運営がいません。",
    accountTitle: "アカウント・外観設定",
    nameLabel: "名前", photoLabel: "プロフィール画像（ファイルまたはURL）",
    langLabel: "言語と向き", colorLabel: "サブカラー",
    saveAccount: "変更を保存", savedMsg: "保存しました！",
    rulesTitle: "プラットフォームルール（100項目）"
  }
};

const RULE_TEMPLATES = {
  ar: (n) => `بند ${n}: الالتزام بالنظام واحترام الإدارة والأساتذة والأعضاء.`,
  fr: (n) => `Article ${n} : Respecter le règlement, l'administration, les enseignants et les membres.`,
  en: (n) => `Rule ${n}: Follow the rules and respect administration, teachers, and members.`,
  ko: (n) => `규칙 ${n}: 규정을 준수하고 운영진, 교사, 회원을 존중하세요.`,
  zh: (n) => `第 ${n} 条：遵守规则，尊重管理团队、老师和成员。`,
  ja: (n) => `ルール ${n}：規定を守り、運営・教員・メンバーを尊重してください。`
};

const COLOR_SWATCHES = [
  "#3b82f6", "#ef4444", "#22c55e", "#eab308", "#a855f7",
  "#ec4899", "#06b6d4", "#f97316", "#14b8a6", "#ffffff"
];

let currentLang = localStorage.getItem("portal_lang") || "ar";
let currentAccent = localStorage.getItem("portal_accent") || "#3b82f6";
let draftAvatarData = "";

function hexToRgb(hex) {
  const clean = String(hex || "#3b82f6").replace("#", "").trim();
  if (clean.length !== 6) return { r: 59, g: 130, b: 246 };
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function applyAccent(color) {
  currentAccent = color || "#3b82f6";
  const { r, g, b } = hexToRgb(currentAccent);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const contrast = luminance > 0.65 ? "#0b0d12" : "#ffffff";

  const style = document.documentElement.style;
  style.setProperty("--accent", currentAccent);
  style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, 0.22)`);
  style.setProperty("--accent-contrast", contrast);
  localStorage.setItem("portal_accent", currentAccent);
}

function applyLanguage(lang) {
  currentLang = LANGUAGES[lang] ? lang : "ar";
  const cfg = LANGUAGES[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = cfg.dir;
  document.body.dir = cfg.dir;
  localStorage.setItem("portal_lang", currentLang);

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (cfg[key]) el.textContent = cfg[key];
  });
  const titleInput = document.getElementById("post-title");
  const bodyInput = document.getElementById("post-body");
  if (titleInput) titleInput.placeholder = cfg.postTitlePh;
  if (bodyInput) bodyInput.placeholder = cfg.postBodyPh;
}

applyLanguage(currentLang);
applyAccent(currentAccent);

// تأثير الثلج
const canvas = document.getElementById("snow-canvas");
const ctx = canvas.getContext("2d");
let flakes = [];
function resizeSnow() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  flakes = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: Math.random() * 2.4 + 0.8, s: Math.random() * 0.9 + 0.35, d: Math.random() * 0.6 - 0.3
  }));
}
resizeSnow();
window.addEventListener("resize", resizeSnow);
(function drawSnow() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  ctx.fillStyle = isLight ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.65)";
  ctx.beginPath();
  for (const f of flakes) {
    ctx.moveTo(f.x, f.y);
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    f.y += f.s; f.x += f.d;
    if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
  }
  ctx.fill();
  requestAnimationFrame(drawSnow);
})();

const STAFF_RANKS = new Set(["owner", "alph", "alpha"]);
const isStaffRank = (role) => STAFF_RANKS.has(String(role || "").trim().toLowerCase());
const escapeHtml = (str) => String(str || "").replace(/[&<>"']/g, (m) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[m]));

const getRulesLines = (lang) => {
  const fn = RULE_TEMPLATES[lang] || RULE_TEMPLATES.ar;
  return Array.from({ length: 100 }, (_, i) => fn(i + 1));
};

let currentUser = null;
let currentTab = "news";
let postsCache = [];
let usersCache = [];

const sidebarEl = document.getElementById("sidebar");
const toggleBtn = document.getElementById("sidebar-toggle");
function setCollapsed(collapsed) {
  sidebarEl?.classList.toggle("collapsed", collapsed);
  localStorage.setItem("sidebar_collapsed", String(collapsed));
}
setCollapsed(localStorage.getItem("sidebar_collapsed") === "true");
toggleBtn?.addEventListener("click", () => setCollapsed(!sidebarEl?.classList.contains("collapsed")));

document.getElementById("theme-toggle").onclick = () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  document.body.setAttribute("data-theme", next);
};

document.getElementById("login-google-btn").onclick = async () => {
  const errBox = document.getElementById("auth-error");
  errBox.textContent = "";
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) { errBox.textContent = e.message; }
};
document.getElementById("logout-btn").onclick = () => signOut(auth);

function renderAvatarEl(el, user) {
  if (!el) return;
  const letter = escapeHtml((user?.name || "U")[0]?.toUpperCase() || "U");
  if (user?.photoURL) {
    el.innerHTML = `<img src="${escapeHtml(user.photoURL)}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`;
  } else {
    el.textContent = letter;
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    document.getElementById("landing-view").style.display = "flex";
    document.getElementById("app-view").style.display = "none";
    return;
  }
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const isOwner = user.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
    await setDoc(ref, {
      uid: user.uid, email: user.email.toLowerCase(),
      name: user.displayName || user.email.split("@")[0],
      photoURL: user.photoURL || "",
      accent: currentAccent,
      role: isOwner ? "owner" : "member", banned: false
    });
  }
  onSnapshot(ref, (d) => {
    currentUser = d.data();
    if (!currentUser) return;
    if (currentUser.banned) { signOut(auth); return; }
    if (currentUser.accent) applyAccent(currentUser.accent);
    document.getElementById("landing-view").style.display = "none";
    document.getElementById("app-view").style.display = "flex";
    document.getElementById("user-name").textContent = currentUser.name;
    document.getElementById("user-role").textContent = String(currentUser.role || "member").toUpperCase();
    renderAvatarEl(document.getElementById("user-avatar"), currentUser);

    const canPost = ["owner", "alph", "alpha", "vip"].includes(String(currentUser.role || "").toLowerCase());
    document.getElementById("post-box").style.display = canPost ? "flex" : "none";
    document.getElementById("console-tab").style.display = "flex";
    syncConsoleBox();
    render();
  });
});

function syncConsoleBox() {
  const consoleBox = document.getElementById("console-box");
  consoleBox.style.display = (currentTab === "console" && isStaffRank(currentUser?.role)) ? "block" : "none";
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav-btn").forEach((x) => x.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    syncConsoleBox();
    render();
  };
});

onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc")), (s) => {
  postsCache = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  render();
});

onSnapshot(collection(db, "users"), (s) => {
  usersCache = s.docs.map((d) => d.data());
  if (currentTab === "members" || currentTab === "console") render();
});

document.getElementById("publish-post-btn").onclick = async () => {
  const title = document.getElementById("post-title").value.trim();
  const body = document.getElementById("post-body").value.trim();
  const category = document.getElementById("post-category").value;
  if (!title || !body) return;
  await addDoc(collection(db, "posts"), {
    title, body, category,
    authorId: currentUser.uid, authorName: currentUser.name, authorRole: currentUser.role,
    likes: [], dislikes: [], createdAt: serverTimestamp()
  });
  document.getElementById("post-title").value = "";
  document.getElementById("post-body").value = "";
};

window.reactPost = async (id, type) => {
  const ref = doc(db, "posts", id);
  const p = postsCache.find((x) => x.id === id);
  const uid = currentUser.uid;
  if (type === "like") {
    await updateDoc(ref, { likes: p.likes?.includes(uid) ? arrayRemove(uid) : arrayUnion(uid), dislikes: arrayRemove(uid) });
  } else {
    await updateDoc(ref, { dislikes: p.dislikes?.includes(uid) ? arrayRemove(uid) : arrayUnion(uid), likes: arrayRemove(uid) });
  }
};

document.getElementById("cmd-run").onclick = async () => {
  const out = document.getElementById("cmd-output");
  if (!isStaffRank(currentUser?.role)) { out.textContent = "OWNER / ALPH only."; return; }
  const parts = document.getElementById("cmd-input").value.trim().split(/\s+/);
  if (parts[0] === "/help") out.textContent = "/list\n/rank set <email> <owner|alph|vip|member>\n/ban <email>\n/unban <email>";
  else if (parts[0] === "/list") out.textContent = usersCache.map((u) => `${u.email} | ${String(u.role).toUpperCase()} | banned:${u.banned}`).join("\n");
  else if (parts[0] === "/rank" && parts[1] === "set") {
    const target = usersCache.find((u) => u.email === parts[2]?.toLowerCase());
    if (!target) return (out.textContent = "User not found.");
    await updateDoc(doc(db, "users", target.uid), { role: parts[3] });
    out.textContent = `Updated ${target.email} -> ${parts[3]}`;
  } else if (parts[0] === "/ban" || parts[0] === "/unban") {
    const target = usersCache.find((u) => u.email === parts[1]?.toLowerCase());
    if (!target) return (out.textContent = "User not found.");
    await updateDoc(doc(db, "users", target.uid), { banned: parts[0] === "/ban" });
    out.textContent = `Updated ban status for ${target.email}`;
  } else out.textContent = "Unknown command.";
};

function render() {
  const feed = document.getElementById("feed");
  const cfg = LANGUAGES[currentLang] || LANGUAGES.ar;

  if (currentTab === "console") {
    const staff = usersCache.filter((u) => isStaffRank(u.role));
    feed.innerHTML = staff.length
      ? staff.map((u) => `<div class="card member-row"><div class="member-avatar">${u.photoURL ? `<img src="${escapeHtml(u.photoURL)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : escapeHtml((u.name || "U")[0]?.toUpperCase())}</div><strong>${escapeHtml(u.name || u.email)}</strong><span class="role-badge">${String(u.role).toUpperCase()}</span></div>`).join("")
      : `<div class="card post"><p>${cfg.noStaff}</p></div>`;
    return;
  }

  if (currentTab === "account") {
    draftAvatarData = currentUser?.photoURL || "";
    feed.innerHTML = `
      <div class="card">
        <h3>${cfg.accountTitle}</h3>
        <div class="account-grid">
          <div>
            <div class="avatar-preview-wrap">
              <div id="acc-preview" class="avatar-preview"></div>
              <div>
                <div><strong>${escapeHtml(currentUser?.name || "")}</strong></div>
                <div style="color:var(--muted);font-size:14px;">${escapeHtml(currentUser?.email || "")}</div>
                <span class="role-badge">${String(currentUser?.role || "member").toUpperCase()}</span>
              </div>
            </div>
            <div class="account-field">
              <label>${cfg.nameLabel}</label>
              <input id="acc-name" class="account-input" type="text" value="${escapeHtml(currentUser?.name || "")}" />
            </div>
            <div class="account-field">
              <label>${cfg.photoLabel}</label>
              <input id="acc-file" class="account-input" type="file" accept="image/*" />
              <input id="acc-url" class="account-input" type="text" placeholder="https://..." value="${escapeHtml(currentUser?.photoURL || "")}" />
            </div>
          </div>

          <div>
            <div class="account-field">
              <label>${cfg.langLabel}</label>
              <select id="acc-lang" class="account-input">
                ${Object.entries(LANGUAGES).map(([k, v]) => `<option value="${k}" ${currentLang === k ? "selected" : ""}>${v.label}</option>`).join("")}
              </select>
            </div>
            <div class="account-field">
              <label>${cfg.colorLabel}</label>
              <div class="color-row">
                <input id="acc-color" class="color-picker" type="color" value="${escapeHtml(currentAccent)}" />
                ${COLOR_SWATCHES.map((c) => `<button type="button" class="swatch-btn" data-color="${c}" style="background:${c};"></button>`).join("")}
              </div>
            </div>
            <button id="acc-save" class="primary-btn" type="button">${cfg.saveAccount}</button>
            <div id="acc-status" style="margin-top:10px;font-weight:700;color:var(--accent);"></div>
          </div>
        </div>
      </div>
    `;
    renderAvatarEl(document.getElementById("acc-preview"), { ...currentUser, photoURL: draftAvatarData });

    document.getElementById("acc-file").onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        draftAvatarData = String(reader.result || "");
        document.getElementById("acc-url").value = draftAvatarData;
        renderAvatarEl(document.getElementById("acc-preview"), { ...currentUser, photoURL: draftAvatarData });
      };
      reader.readAsDataURL(file);
    };

    document.getElementById("acc-url").oninput = (e) => {
      draftAvatarData = e.target.value.trim();
      renderAvatarEl(document.getElementById("acc-preview"), { ...currentUser, photoURL: draftAvatarData });
    };

    document.getElementById("acc-lang").onchange = (e) => {
      applyLanguage(e.target.value);
      render();
    };

    document.getElementById("acc-color").oninput = (e) => applyAccent(e.target.value);
    document.querySelectorAll(".swatch-btn").forEach((b) => {
      b.onclick = () => {
        applyAccent(b.dataset.color);
        document.getElementById("acc-color").value = b.dataset.color;
      };
    });

    document.getElementById("acc-save").onclick = async () => {
      const newName = document.getElementById("acc-name").value.trim() || currentUser.name;
      const newPhoto = document.getElementById("acc-url").value.trim();
      await updateDoc(doc(db, "users", currentUser.uid), {
        name: newName,
        photoURL: newPhoto,
        accent: currentAccent
      });
      document.getElementById("acc-status").textContent = cfg.savedMsg;
    };
    return;
  }

  if (currentTab === "rules") {
    const lines = getRulesLines(currentLang);
    feed.innerHTML = `<div class="card rules-box"><h3>${cfg.rulesTitle}</h3><ol class="rules-list">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ol></div>`;
    return;
  }

  if (currentTab === "members") {
    feed.innerHTML = usersCache.map((u) => `<div class="card member-row"><div class="member-avatar">${u.photoURL ? `<img src="${escapeHtml(u.photoURL)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : escapeHtml((u.name || "U")[0]?.toUpperCase())}</div><strong>${escapeHtml(u.name)}</strong><span class="role-badge">${String(u.role || "member").toUpperCase()}</span></div>`).join("");
    return;
  }

  const filtered = postsCache.filter((p) => p.category === currentTab);
  feed.innerHTML = filtered.length ? filtered.map((p) => `
    <div class="card post">
      <div class="post-meta"><span>${escapeHtml(p.authorName)}</span><span>${String(p.authorRole || "").toUpperCase()}</span></div>
      <h3>${escapeHtml(p.title)}</h3>
      <p>${escapeHtml(p.body)}</p>
      <div class="reactions">
        <button class="react-btn ${p.likes?.includes(currentUser?.uid) ? "active" : ""}" onclick="reactPost('${p.id}','like')">👍 ${p.likes?.length || 0}</button>
        <button class="react-btn ${p.dislikes?.includes(currentUser?.uid) ? "active" : ""}" onclick="reactPost('${p.id}','dislike')">👎 ${p.dislikes?.length || 0}</button>
      </div>
    </div>
  `).join("") : `<div class="card post"><p>${cfg.noPosts}</p></div>`;
}
