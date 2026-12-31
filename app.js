import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, collection, addDoc,
  query, orderBy, onSnapshot, serverTimestamp, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const OWNER_EMAIL = "YOUR_GMAIL@gmail.com"; // <-- ضع إيميلك هنا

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

// تأثير الثلج المتساقط
const canvas = document.getElementById("snow-canvas");
const ctx = canvas.getContext("2d");
let flakes = [];
function resizeSnow() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  flakes = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2.4 + 0.8,
    s: Math.random() * 0.9 + 0.35,
    d: Math.random() * 0.6 - 0.3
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
    f.y += f.s;
    f.x += f.d;
    if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
  }
  ctx.fill();
  requestAnimationFrame(drawSnow);
})();

const STAFF_RANKS = new Set(["owner", "alph", "alpha"]);
function isStaffRank(role) {
  return STAFF_RANKS.has(String(role || "").trim().toLowerCase());
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

let currentUser = null;
let currentTab = "news";
let postsCache = [];
let usersCache = [];

// طي الشريط الجانبي (رموز فقط) وحفظ الحالة
const sidebarEl = document.querySelector(".sidebar") || document.getElementById("sidebar");
const sidebarToggleBtn = document.getElementById("sidebar-toggle") || document.getElementById("toggleSidebarBtn");
function applySidebarCollapsed(collapsed) {
  if (!sidebarEl) return;
  sidebarEl.classList.toggle("collapsed", collapsed);
  localStorage.setItem("sidebar_collapsed", String(collapsed));
}
if (sidebarEl) {
  applySidebarCollapsed(localStorage.getItem("sidebar_collapsed") === "true");
}
if (sidebarToggleBtn) {
  sidebarToggleBtn.onclick = () => {
    applySidebarCollapsed(!(sidebarEl?.classList.contains("collapsed")));
  };
}

const themeToggle = document.getElementById("theme-toggle");
if (themeToggle) {
  themeToggle.onclick = () => {
    const root = document.documentElement;
    root.setAttribute("data-theme", root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  };
}

document.getElementById("login-google-btn").onclick = async () => {
  const errBox = document.getElementById("auth-error");
  errBox.textContent = "";
  if (location.protocol === "file:") {
    errBox.textContent = "افتح الموقع عبر Live Server في VS Code وليس كملف file:// حتى يعمل تسجيل الدخول.";
    return;
  }
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    errBox.textContent = "خطأ في الدخول: " + e.message;
  }
};

document.getElementById("logout-btn").onclick = () => signOut(auth);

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
      uid: user.uid,
      email: user.email.toLowerCase(),
      name: user.displayName || user.email.split("@")[0],
      role: isOwner ? "owner" : "member",
      banned: false
    });
  }
  onSnapshot(ref, (d) => {
    currentUser = d.data();
    if (!currentUser) return;
    if (currentUser.banned) { alert("حسابك محظور من المنصة."); signOut(auth); return; }
    document.getElementById("landing-view").style.display = "none";
    document.getElementById("app-view").style.display = "flex";
    document.getElementById("user-name").textContent = currentUser.name;
    document.getElementById("user-avatar").textContent = currentUser.name[0]?.toUpperCase() || "U";
    document.getElementById("user-role").textContent = String(currentUser.role || "member").toUpperCase();

    const canPost = ["owner", "alph", "alpha", "vip"].includes(String(currentUser.role || "").toLowerCase());
    document.getElementById("post-box").style.display = canPost ? "flex" : "none";

    // زر المشرفين ظاهر للجميع
    const consoleTab = document.getElementById("console-tab");
    if (consoleTab) consoleTab.style.display = "block";

    // صندوق الأوامر الإدارية لرتبتي owner و alph فقط
    const consoleBox = document.getElementById("console-box");
    if (consoleBox) {
      const canManage = isStaffRank(currentUser.role);
      consoleBox.style.display = (currentTab === "console" && canManage) ? "block" : "none";
    }
    render();
  });
});

document.querySelectorAll(".nav-btn").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll(".nav-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    currentTab = b.dataset.tab;
    const consoleBox = document.getElementById("console-box");
    if (consoleBox) {
      consoleBox.style.display = (currentTab === "console" && isStaffRank(currentUser?.role)) ? "block" : "none";
    }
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
    await updateDoc(ref, {
      likes: p.likes?.includes(uid) ? arrayRemove(uid) : arrayUnion(uid),
      dislikes: arrayRemove(uid)
    });
  } else {
    await updateDoc(ref, {
      dislikes: p.dislikes?.includes(uid) ? arrayRemove(uid) : arrayUnion(uid),
      likes: arrayRemove(uid)
    });
  }
};

document.getElementById("cmd-run").onclick = async () => {
  const out = document.getElementById("cmd-output");
  if (!isStaffRank(currentUser?.role)) {
    out.textContent = "هذا القسم مخصص للمشرفين (owner / alph) فقط.";
    return;
  }
  const parts = document.getElementById("cmd-input").value.trim().split(/\s+/);
  if (parts[0] === "/help") {
    out.textContent = "/list\n/rank set <email> <owner|alph|vip|member>\n/ban <email>\n/unban <email>";
  } else if (parts[0] === "/list") {
    out.textContent = usersCache.map((u) => `${u.email} | ${String(u.role).toUpperCase()} | banned:${u.banned}`).join("\n");
  } else if (parts[0] === "/rank" && parts[1] === "set") {
    const target = usersCache.find((u) => u.email === parts[2]?.toLowerCase());
    if (!target) return (out.textContent = "User not found.");
    await updateDoc(doc(db, "users", target.uid), { role: parts[3] });
    out.textContent = `Updated ${target.email} -> ${parts[3]}`;
  } else if (parts[0] === "/ban" || parts[0] === "/unban") {
    const target = usersCache.find((u) => u.email === parts[1]?.toLowerCase());
    if (!target) return (out.textContent = "User not found.");
    await updateDoc(doc(db, "users", target.uid), { banned: parts[0] === "/ban" });
    out.textContent = `Updated ban status for ${target.email}`;
  } else {
    out.textContent = "Unknown command. Type /help";
  }
};

function render() {
  const feed = document.getElementById("feed");
  if (currentTab === "console") {
    const staff = usersCache.filter((u) => isStaffRank(u.role));
    feed.innerHTML = staff.length
      ? staff.map((u) => `
          <div class="card post">
            <strong>${escapeHtml(u.name || u.email)}</strong>
            <span class="role-badge">(${String(u.role).toUpperCase()})</span>
          </div>
        `).join("")
      : `<div class="card post"><p>لا يوجد مشرفون برتبة OWNER أو ALPH حالياً.</p></div>`;
    return;
  }
  if (currentTab === "rules") {
    feed.innerHTML = `<div class="card post"><h3>قوانين المنصة</h3><p>1. احترام الإدارة والأساتذة والتلاميذ.\n2. يمنع انتحال أي رتبة إدارية.\n3. المنصة مخصصة للأخبار والفروض بدون تعليقات جانبية.</p></div>`;
    return;
  }
  if (currentTab === "members") {
    feed.innerHTML = usersCache.map((u) => `<div class="card post"><strong>${escapeHtml(u.name)}</strong> <span class="role-badge">(${String(u.role || "member").toUpperCase()})</span></div>`).join("");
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
  `).join("") : `<div class="card post"><p>لا توجد منشورات في هذا القسم بعد.</p></div>`;
}
