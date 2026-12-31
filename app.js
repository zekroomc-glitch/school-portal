import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, collection, addDoc,
  query, orderBy, onSnapshot, serverTimestamp, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// ضع إيميلك هنا ليأخذ رتبة owner تلقائياً عند أول دخول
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

// تأثير الثلج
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
const isStaffRank = (role) => STAFF_RANKS.has(String(role || "").trim().toLowerCase());
const escapeHtml = (str) => String(str || "").replace(/[&<>"']/g, (m) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[m]));

const RULES_LINES = [
  "1. احترام جميع أعضاء المنصة والأساتذة والإدارة.",
  "2. يمنع انتحال أي رتبة إدارية أو استخدام أسماء مضللة.",
  "3. الالتزام باللغة اللائقة في العناوين والمنشورات.",
  "4. يمنع نشر الروابط الخارجية المشبوهة أو الملفات الضارة.",
  "5. المنصة مخصصة للأخبار الرسمية والفروض والاختبارات.",
  "6. يمنع تكرار المنشور نفسه أكثر من مرتين في اليوم.",
  "7. التحقق من صحة مواعيد الفروض قبل نشرها.",
  "8. احترام خصوصية التلاميذ وعدم نشر صورهم دون إذن.",
  "9. عدم مشاركة بيانات الحسابات أو كلمات المرور.",
  "10. الالتزام بقسم الأخبار للأحداث العامة فقط.",
  "11. الالتزام بقسم الفروض والاختبارات للواجبات الدراسية.",
  "12. يمنع استغلال التفاعلات (إعجاب/عدم إعجاب) للتنمر.",
  "13. رتبة OWNER تملك الصلاحية الكاملة لإدارة المنصة.",
  "14. رتبة ALPH تساعد في الإشراف والتنظيم والمتابعة.",
  "15. رتبة VIP تمنح أولوية عرض ومزايا محددة دون صلاحيات حظر.",
  "16. رتبة MEMBER هي الرتبة الافتراضية لجميع الأعضاء.",
  "17. يمنع طلب ترقية الرتب بشكل متكرر أو مزعج.",
  "18. القرارات الإدارية الموثقة ملزمة للجميع.",
  "19. يحق للإدارة مراجعة أي منشور مخالف وحذفه.",
  "20. يمنع التحريض أو إثارة النزاعات بين الأقسام.",
  "21. احترام حقوق الملكية الفكرية عند نقل الملخصات.",
  "22. ذكر المصدر عند نقل أي خبر أو معلومة خارجية.",
  "23. يمنع استخدام الحسابات الوهمية للالتفاف على القوانين.",
  "24. الإبلاغ عن الأخطاء التقنية يتم بهدوء ووضوح.",
  "25. عدم التلاعب بأوامر الكونسول أو محاولة اختراقها.",
  "26. الحفاظ على وضوح العناوين وتجنب الرموز العشوائية.",
  "27. الالتزام بالمواعيد المعلنة للامتحانات الاستدراكية.",
  "28. يمنع نشر الإعلانات التجارية غير المعتمدة.",
  "29. عدم إرسال رسائل مسيئة عبر أي حقل نصي.",
  "30. التعاون بين التلاميذ لتبادل الفائدة العلمية.",
  "31. مراجعة قسم الحساب للتأكد من صحة بياناتك.",
  "32. عدم تسجيل الدخول من أجهزة عامة دون تسجيل الخروج.",
  "33. أي مخالفة متكررة قد تؤدي إلى حظر مؤقت.",
  "34. المخالفات الجسيمة قد تؤدي إلى حظر دائم.",
  "35. يحق للمشرف طلب توضيح قبل تطبيق العقوبة.",
  "36. عدم نشر شائعات حول نتائج الاختبارات.",
  "37. الالتزام بتنسيق المنشورات لسهولة القراءة.",
  "38. يمنع استخدام أسماء تحتوي على إيحاءات سياسية.",
  "39. يمنع استخدام أسماء تحتوي على إيحاءات دينية خلافية.",
  "40. احترام اختلاف المستويات الدراسية بين التلاميذ.",
  "41. عدم تجاهل تنبيهات المشرفين.",
  "42. الالتزام بالهدوء أثناء فترات المراجعة.",
  "43. التحقق من القسم الصحيح قبل الضغط على نشر.",
  "44. عدم إرفاق نصوص فارغة أو بلا معنى.",
  "45. حفظ نسخة احتياطية من فروضك خارج المنصة.",
  "46. عدم الاعتماد على المنصة كأرشيف قانوني وحيد.",
  "47. احترام وقت المشرفين أثناء ساعات الراحة.",
  "48. يمنع انتحال صفة أستاذ أو مدير.",
  "49. الالتزام بآداب الحوار في كل الأوقات.",
  "50. عدم نشر معلومات شخصية لأي عضو.",
  "51. عدم محاولة إسقاط أو تعطيل خدمات المنصة.",
  "52. الإبلاغ الفوري عن أي حساب مخترق.",
  "53. عدم استخدام ثغرات المتصفح لتغيير الرتب.",
  "54. الالتزام بالحدود المسموحة في الأوامر الإدارية.",
  "55. توثيق سبب الحظر أو تعديل الرتبة إن أمكن.",
  "56. عدم إساءة استخدام صلاحيات النشر.",
  "57. مراجعة القوانين دورياً بعد كل تحديث.",
  "58. قبول التعديلات التطويرية على الواجهة والنظام.",
  "59. عدم نشر محتوى خارج عن السياق المدرسي.",
  "60. الحفاظ على طابع المنصة الرسمي والمنظم.",
  "61. عدم التشهير بأي طالب أو أستاذ.",
  "62. الالتزام بترتيب الأولويات: الدراسة أولاً.",
  "63. عدم نسخ منشورات الآخرين ونسبها لنفسك.",
  "64. التأكد من دقة الأرقام والتواريخ في الإعلانات.",
  "65. عدم استخدام رموز تعبيرية مفرطة تشتت القراءة.",
  "66. احترام قرارات إغلاق أو أرشفة المواضيع.",
  "67. عدم الضغط العشوائي على أزرار الإدارة.",
  "68. التواصل مع الإدارة عبر القنوات المعتمدة فقط.",
  "69. عدم نشر محتوى يسيء للنظام التعليمي.",
  "70. الالتزام بالشفافية في الإعلانات المدرسية.",
  "71. عدم استغلال الثغرات الإملائية للسخرية.",
  "72. مساعدة الجدد على فهم أقسام المنصة.",
  "73. عدم ترك الحساب مفتوحاً أمام الغير.",
  "74. الالتزام بالحد الأدنى من الوضوح في العناوين.",
  "75. عدم نشر ملفات غير متعلقة بالمواد الدراسية.",
  "76. احترام التنوع الثقافي واللغوي.",
  "77. عدم محاولة تجاوز الحظر بحساب بديل.",
  "78. مراجعة قائمة الأعضاء بروح إيجابية.",
  "79. قائمة المشرفين تعرض أصحاب رتب OWNER و ALPH فقط.",
  "80. عدم إزعاج الإدارة بطلبات غير منطقية.",
  "81. الالتزام بالمعايير الأخلاقية الرقمية.",
  "82. عدم نشر محتوى عنيف أو صادم.",
  "83. احترام خصوصية الرسائل والتنبيهات.",
  "84. عدم استخدام عبارات استفزازية.",
  "85. الالتزام بتحديث المتصفح لضمان الأمان.",
  "86. عدم مشاركة روابط الدعوة في مجموعات عشوائية.",
  "87. التأكد من تسجيل الخروج بعد الانتهاء.",
  "88. الالتزام بتعليمات المراقبة وقت الاختبارات.",
  "89. عدم نشر تسريبات غير مؤكدة.",
  "90. تقدير مجهود المتطوعين والمنظمين.",
  "91. عدم تحويل المنصة إلى دردشة جانبية.",
  "92. الالتزام بالوضوح عند طلب تعديل منشور.",
  "93. عدم استخدام أسماء متشابهة للإرباك.",
  "94. احترام صلاحيات كل رتبة دون جدال عقيم.",
  "95. الإبلاغ عن أي خلل في عرض الرتب.",
  "96. الحفاظ على نظافة المحتوى وأناقته.",
  "97. الالتزام بالمسؤولية الفردية لكل حساب.",
  "98. عدم نشر مواد محمية بحقوق نشر دون إذن.",
  "99. التعاون لإبقاء المنصة آمنة وموثوقة.",
  "100. استمرارك في استخدام المنصة يعني موافقتك على هذه القوانين."
];

let currentUser = null;
let currentTab = "news";
let postsCache = [];
let usersCache = [];

// طي الشريط الجانبي وحفظ الحالة
const sidebarEl = document.getElementById("sidebar");
const toggleBtn = document.getElementById("sidebar-toggle");
function setCollapsed(collapsed) {
  sidebarEl?.classList.toggle("collapsed", collapsed);
  localStorage.setItem("sidebar_collapsed", String(collapsed));
}
setCollapsed(localStorage.getItem("sidebar_collapsed") === "true");
toggleBtn?.addEventListener("click", () => setCollapsed(!sidebarEl?.classList.contains("collapsed")));

// المظهر
document.getElementById("theme-toggle").onclick = () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  document.body.setAttribute("data-theme", next);
};

// تسجيل الدخول والخروج
document.getElementById("login-google-btn").onclick = async () => {
  const errBox = document.getElementById("auth-error");
  errBox.textContent = "";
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
    document.getElementById("user-avatar").textContent = currentUser.name?.[0]?.toUpperCase() || "U";
    document.getElementById("user-role").textContent = String(currentUser.role || "member").toUpperCase();

    const roleLower = String(currentUser.role || "").toLowerCase();
    const canPost = ["owner", "alph", "alpha", "vip"].includes(roleLower);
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
    out.textContent = "الأوامر متاحة لرتبتي OWNER و ALPH فقط.";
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
            <span class="role-badge">${String(u.role).toUpperCase()}</span>
          </div>
        `).join("")
      : `<div class="card post"><p>لا يوجد مشرفون برتبة OWNER أو ALPH حالياً.</p></div>`;
    return;
  }

  if (currentTab === "account") {
    feed.innerHTML = `
      <div class="card post">
        <h3>معلومات الحساب</h3>
        <p>الاسم: ${escapeHtml(currentUser?.name || "")}</p>
        <p>البريد الإلكتروني: ${escapeHtml(currentUser?.email || "")}</p>
        <p>الرتبة: <span class="role-badge">${String(currentUser?.role || "member").toUpperCase()}</span></p>
        <p>UID: <code>${escapeHtml(currentUser?.uid || "")}</code></p>
      </div>
    `;
    return;
  }

  if (currentTab === "rules") {
    feed.innerHTML = `
      <div class="card rules-box">
        <h3>قوانين المنصة (100 بند)</h3>
        <ol class="rules-list">
          ${RULES_LINES.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
        </ol>
      </div>
    `;
    return;
  }

  if (currentTab === "members") {
    feed.innerHTML = usersCache.map((u) => `
      <div class="card post">
        <strong>${escapeHtml(u.name)}</strong>
        <span class="role-badge">${String(u.role || "member").toUpperCase()}</span>
      </div>
    `).join("");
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
