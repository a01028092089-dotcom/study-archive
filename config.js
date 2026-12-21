// 资料站配置文件（按需填写后即可使用，无需修改页面代码）
window.ARCHIVE_CONFIG = {
  siteTitle: "公共学习资料归档站",
  siteSubtitle: "课程真题 · 复习笔记 · 四六级真题与听力",

  // 1. 直连存储前缀（推荐：填入 Cloudflare R2 / OSS / 静态文件服务器域名，结尾不要带斜杠）
  // 填好后，网页内支持单文件“直接下载”和“在线预览 PDF / 播放音频”
  // 例如: "https://files.your-domain.com"
  directBaseUrl: "",

  // 2. GitHub Releases 整包下载配置（填入匿名小号仓库，格式: "用户名/仓库名"）
  githubRepo: "a01028092089-dotcom/study-archive",
  releaseTag: "v1.0",

  // 国内 GitHub 加速节点（可按需增删或调整默认顺序）
  githubMirrors: [
    { label: "国内加速 1 (ghfast)", prefix: "https://ghfast.top/" },
    { label: "国内加速 2 (gh-proxy)", prefix: "https://gh-proxy.com/" },
    { label: "GitHub 原站直连", prefix: "" }
  ],

  // 分类整包文件名（对应 GitHub Release v1.0 资产文件名）
  releasePacks: [
    { id: "01", name: "课程真题合集", file: "01_course_exams.zip", desc: "各学科历年期末试卷（约 258 MB）" },
    { id: "02", name: "复习笔记 + AI 实战手记", file: "02_course_notes_and_ai_guide.zip", desc: "课程笔记、题库及附赠《2026 AI 实战手记》38 页 PDF（约 67 MB）" },
    { id: "03a", name: "英语四级真题与解析", file: "03a_cet4_papers.zip", desc: "历年 CET-4 试卷原卷与答案解析" },
    { id: "03b", name: "英语六级真题与解析", file: "03b_cet6_papers.zip", desc: "历年 CET-6 试卷原卷与答案解析" },
    { id: "04", name: "四六级听力音频", file: "04_cet46_audio.zip", desc: "历年听力 MP3 / M4A 原声（约 749 MB）" }
  ],

  // 3. 网盘分流入口（可选：使用 123云盘 / 夸克 / 百度网盘 时填入，留空则自动隐藏）
  // 示例: { name: "123 云盘（免登录高速）", url: "https://www.123pan.com/s/xxxx", code: "1234" }
  netdiskLinks: [
    { name: "123 云盘（永久 · 免提取码 · 423 份完整散文件）", url: "https://4008314280.share.123pan.cn/123pan/J8Xpwh-VxSw", code: "" },
    { name: "123 云盘（备用链接 · 免提取码）", url: "https://www.123pan.cn/api/srr?sk=J8Xpwh-VxSw&st=s", code: "" }
  ],

  // 4. 轻量防爬虫口令（可选：留空 "" 表示直接打开；设置字符串如 "2026" 后访客需输口令才能查看链接）
  accessPasscode: ""
};
