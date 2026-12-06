# Unicode 检索 · Render 免费部署说明

> 目标：把网站部署到 Render 免费版，拿到一个公网地址。
> 原则：**不给我 Render 密码，只给临时 API Key；部署完立刻撤销。**

---

## 0. 先说结论

### 免费版能部署什么
- 字符搜索、编码查询、偏旁/部件、Emoji/汉字/假名/韩文/泰文筛选
- 推荐 / 最热、搜索历史、注册登录
- 实测内存约 **102 MB**，数据文件约 **4.3 MB**，Render 免费 512 MB 够用

### 免费版不能部署什么
- **本地 AI 模型（Qwen 7B）**：模型 4.5 GB，Render 免费只有 512 MB，还只有 CPU，跑不了
- 但可以接 **免费额度的云端 AI**：Render 只负责转发，模型在云端跑，不占 Render 内存
- 可选 Groq / GitHub Models / Gemini / OpenRouter，都有免费额度，不需要绑卡
- 免费额度有限速，个人使用够；具体步骤见 1.4

### 免费版的限制
- 15 分钟没人访问会自动休眠，下次打开要等 30～60 秒
- 没有持久磁盘，重启/重新部署后 **账号和搜索历史会清空**
- 地址是 `https://xxx.onrender.com`，自带 HTTPS

---

## 1. 你需要准备的三样东西

### 1.1 GitHub 仓库

1. 打开 https://github.com 并登录（没有就注册一个）
2. 右上角 `+` → **New repository**
3. 填写：
   - Repository name：`unicode-search`
   - 可见性：选 **Public**（测试最省事）
   - 不要勾选 README、.gitignore、License
4. 点 **Create repository**
5. 把仓库地址发给我，格式像：
   ```
   https://github.com/你的用户名/unicode-search
   ```

> 如果你坚持用 Private，需要你先在 Render 后台连接 GitHub 并授权这个仓库，否则 Render 拉不到代码。

---

### 1.2 Render 账号 + API Key

1. 打开 https://render.com ，用 GitHub 登录最方便
2. 登录后，右上角头像 → **Account Settings**
3. 左侧找到 **API Keys** → **Create API Key**
4. 名字填 `trae-deploy`，创建
5. 复制以 `rnd_` 开头的 Key（**只显示一次**）

> 注意：
> - 我**不需要**你的 Render 密码、邮箱、支付信息
> - API Key 权限很大，等于临时钥匙，部署完请删除
> - 如果 Render 要求绑定银行卡做验证，需要你自己操作；免费服务不会扣费

---

### 1.3 把 Key 安全地交给我（二选一）

#### 方案 A：放在本地文件（推荐）

1. 在 `D:\Unicode检索` 文件夹里新建一个文本文件
2. 文件名写：`.render_key`
3. 内容只放一行 Key，不要引号、不要空格，例如：
   ```
   rnd_xxxxxxxxxxxxxxxx
   ```
4. 保存时注意：记事本要把“保存类型”选成 **所有文件**，避免变成 `.render_key.txt`
5. 回来告诉我一句：**“Key 放好了”**

我部署完会删除这个文件，你再回 Render 删除 Key。

#### 方案 B：直接粘贴到对话

方便，但 Key 会留在聊天记录里。部署完成后请务必去 Render 删除这个 Key。

---

### 1.4 免费保留 AI（四选一）

Render 免费版自己跑不了 7B 模型，但可以调用**免费额度的云端 API**。下面四家都有免费档，选一家就行，不用绑卡。

> 你只需要建一个 Key，填到 Render 的环境变量里。你本地打不开某家网站就换下一家；Key 建好后由 Render 在美国调用，不受你本地网络影响。

#### 方案一：Groq（推荐，速度快、支持工具调用）

1. 打开 https://console.groq.com 并注册（可用 GitHub/Google 登录）
2. 左侧 **API Keys** → **Create API Key** → 复制 `gsk_...`
3. 部署时在 Render 填：
   ```
   AI_API_KEY=gsk_你的Key
   AI_BASE_URL=https://api.groq.com/openai/v1
   AI_MODEL=llama-3.3-70b-versatile
   ```
4. 免费额度：约每分钟 30 次、每天 1000 次（以控制台显示为准）

#### 方案二：GitHub Models（不用额外注册，有 GitHub 就行）

1. 打开 https://github.com/marketplace/models
2. 生成一个 GitHub Token（Fine-grained，勾选 **Models: Read**）
3. 在 Render 填：
   ```
   AI_API_KEY=github_pat_你的Token
   AI_BASE_URL=https://models.inference.ai.azure.com
   AI_MODEL=gpt-4o-mini
   ```
4. 免费额度按 GitHub 账号等级限速，个人用够

#### 方案三：Google Gemini（质量好，部分地区需要代理）

1. 打开 https://aistudio.google.com/apikey 创建 Key
2. 在 Render 填：
   ```
   AI_API_KEY=你的GeminiKey
   AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
   AI_MODEL=gemini-2.0-flash
   ```
3. 免费档有限速；Key 创建页面在部分地区需要代理，但 Render 调用不受影响

#### 方案四：OpenRouter（免费模型多）

1. 打开 https://openrouter.ai/keys 创建 Key
2. 在 Render 填：
   ```
   AI_API_KEY=sk-or-v1-你的Key
   AI_BASE_URL=https://openrouter.ai/api/v1
   AI_MODEL=meta-llama/llama-3.3-70b-instruct:free
   ```
3. 免费模型有限速，模型可用性以 OpenRouter 页面为准

#### 把 AI Key 交给我

和 Render Key 一样：
1. 在 `D:\Unicode检索` 新建文件 `.ai_key`
2. 内容只放一行 Key
3. 告诉我“AI Key 放好了”

我部署时会把它写成 Render 环境变量，然后删除本地文件。你也可以自己在 Render 后台 **Environment** 里手动添加这三个变量。

---

## 2. GitHub 推送权限怎么给

我要把本地代码推到你的 GitHub 仓库。三种方式，选一种：

### 方式 A：给我一个临时 GitHub Token（最省事）

1. GitHub 右上角头像 → **Settings**
2. 左下角 **Developer settings**
3. **Personal access tokens** → **Fine-grained tokens** → **Generate new token**
4. 设置：
   - Token name：`trae-deploy`
   - Expiration：7 天
   - Repository access：**Only select repositories** → 选 `unicode-search`
   - Permissions → Repository permissions → **Contents：Read and write**
5. 生成后复制 `github_pat_...`
6. 放到 `D:\Unicode检索\.github_token`（方法同上），或直接发我

部署完我会删除文件，你去 GitHub 撤销这个 Token。

### 方式 B：你自己推代码

我把项目打成 zip 给你，你用 GitHub Desktop 或网页上传。这样你不需要给我 GitHub Token，只需要给我仓库地址 + Render Key。

### 方式 C：仓库用 Public，我直接用 Git 推

仍然需要 Token 才能推送，Public 只影响别人能不能看代码，不解决写入权限。

> 推荐方式 A：Token 限制到单个仓库、7 天过期，风险最小。

---

## 3. 你回复我这段模板就行

复制下面这段，填好发给我：

```
仓库地址：https://github.com/你的用户名/unicode-search
分支：main
仓库可见性：Public
GitHub 推送：已放 .github_token / 我自己推 / 需要你打包
Render Key：已放 .render_key / 直接发你
AI：免费云端（Groq / GitHub Models / Gemini / OpenRouter）
AI Key：已放 .ai_key
磁盘：不挂（免费）
```

---

## 4. 我收到后会做什么

1. 检查代码，处理公开仓库的敏感信息：
   - 把开发者模式密码从代码默认值改成只从环境变量读取
   - 确认 `data/app.db` 不会进仓库
2. 初始化 Git、提交、推送到你的仓库
3. 用 Render API 创建免费 Web Service：
   - Runtime：Python 3.11
   - Build：`pip install -r requirements.txt`
   - Start：`python server.py`
   - Plan：free
   - 环境变量：`DEV_PASSWORD=...`、`AI_API_KEY=...`、`AI_BASE_URL=...`、`AI_MODEL=...`
4. 等部署完成，验证：
   - 首页能打开
   - 搜索 `U+1F600`、`碗`、`4个龙`
   - 筛选、注册、登录正常
   - AI 能正常聊天和搜索（免费额度内）
5. 删除本地 `.render_key` / `.github_token` / `.ai_key` 文件
6. 提醒你去 Render、GitHub、AI 平台 **撤销临时 Key/Token**

---

## 5. 免费版部署后的样子

- 右下角 AI 按钮：保留，走免费云端 API
- 免费额度用完或被限速时，AI 会提示失败，搜索不受影响
- 搜索、筛选、推荐、历史、账号：正常
- 15 分钟不访问会休眠，第一次打开慢
- 重启后账号和历史会丢（免费版没有持久磁盘）

---

## 6. 常见问题

### 为什么不能把 Qwen 7B 一起放上去？
Render 免费实例 512 MB 内存，模型 4.5 GB，且没有 GPU。即使付费，CPU 跑 7B 也很慢，不划算。

### 想要 AI 又不想花钱，可以吗？
可以。用 Groq / GitHub Models / Gemini / OpenRouter 的免费额度，Render 免费版只做转发。免费档有限速，个人使用够；具体步骤见 1.4。

### API Key 会不会泄露？
- 我只在部署时使用
- 本地文件部署后删除
- 你可以随时在 Render 后台删除 Key，删除后立即失效

### 为什么还要 GitHub Token？
因为代码现在不在 GitHub 上，需要先推上去。Token 可以限制到只写这一个仓库、7 天过期。

### 必须公开仓库吗？
不一定。Public 最省事；Private 需要你先在 Render 里连接 GitHub 并授权仓库。

---

## 7. 一句话流程

```
建 GitHub 仓库
   ↓
建 Render API Key（rnd_...）
   ↓
选一家免费 AI，建 Key（Groq / GitHub Models / Gemini / OpenRouter）
   ↓
Key 放到 D:\Unicode检索\.render_key 和 .ai_key
   ↓
GitHub Token 放到 D:\Unicode检索\.github_token（或你自己推代码）
   ↓
告诉我“好了”
   ↓
我推送代码 + 创建 Render 免费服务 + 配好 AI + 验证
   ↓
你撤销 Render Key / GitHub Token / AI Key
```
