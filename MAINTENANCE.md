# 网站日常维护指南

这个网站采用“内容和页面程序分开”的方式。绝大多数日常更新只需要修改 `content/` 或 `content_zh/`，不需要修改 `src/` 中的程序。

## 日常更新，双击 update-website.cmd

在 `C:\Users\Haotian Liu\website-migration\new-website` 里双击 **update-website.cmd**。也可以为它创建桌面快捷方式，原文件留在网站目录。工具会自行进入正确的目录。

1. **更新到本地**。添加学术服务选 `8`。输入 `1` 或直接按回车核对 Scholar 和专利，选 `2` 只刷新引用和学术指标，选 `3` 单独更新专利，选 `4` 只预览论文和专利变化。
2. **查看结果**。学术服务在窗口内预览中英文内容。论文和专利的核对报告在 `tmp/scholar-review.txt` 和 `tmp/patents-review.txt`，每次运行会重写所选来源的报告。某一来源失败时保留该来源的原数据，另一项可以成功。提示 503 时稍后单独重试失败的来源。
3. **决定是否上线**。再次双击，平时发布数据和学术服务选 `5`。如果还有脚本、文档或其他网站改动需要一起发布，选 `7`。核对文件清单，输入大写 `PUBLISH` 并回车才会构建、提交和推送。直接回车可取消。随后到 [GitHub Actions](https://github.com/liuhtbupt/liuhtbupt.github.io/actions) 查看部署结果。

选 `5` 只允许已跟踪的论文库、Scholar 数据、中英文专利和学术服务文件有改动。手动编辑新闻、图片等内容时用 `7`，它只接收指定的网站文件。两种发布方式都要求当前分支为 `main`，暂存区为空，本地与 GitHub 提交一致。若刚在 GitHub 网页改过内容，请在**本地尚无改动时**先运行 `git pull --ff-only origin main`。已有本地更改时先查看 `git status`，不要强制覆盖。如已提交但推送失败，恢复网络后在网站目录执行 `git push origin main` 即可。

遇到 Google 验证页时，在浏览器打开 [Scholar 主页](https://scholar.google.com/citations?user=X1kpc84AAAAJ&hl=en&pagesize=100)，展开所有论文，确认能看到统计和年度图，按 Ctrl+S 保存为完整网页。再选 `6`，拖入保存的 HTML 文件，回车后输入保存日期，例如 `2026-12-20`。网页可保存在本地 `tmp`，不要上传。

双击工具会检测本机代理端口 7890。使用其他端口时可设置环境变量 `SITE_PROXY`。此工具按需运行，不会在后台定时发布。换电脑时先安装 Git、Node.js、Python 及下文列出的依赖，在项目目录执行一次 `npm ci`。

## 第一次上线 GitHub Pages（本机已完成，无需重复）

线上仓库是 `https://github.com/liuhtbupt/liuhtbupt.github.io`。旧网站目前在 `master` 分支，新网站使用 `main` 分支。第一次上线时不要删除 `master`，先把它保留为旧站备份。

在 PowerShell 中执行：

```powershell
cd "C:\Users\Haotian Liu\website-migration\new-website"
git add .
git status
git commit -m "Migrate academic website to PRISM"
git remote add origin https://github.com/liuhtbupt/liuhtbupt.github.io.git
git push -u origin main
```

如果第一次提交提示没有设置姓名和邮箱，先执行下面两句，再重新运行 `git commit`；邮箱换成自己的 GitHub 邮箱：

```powershell
git config user.name "Haotian Liu"
git config user.email "你的 GitHub 邮箱"
```

推送时如果弹出 GitHub 登录窗口，按提示在浏览器登录并授权。推送完成后，在 GitHub 仓库中设置：

1. **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. **Settings → General → Default branch** 将默认分支改为 `main`。
3. **Actions → Deploy PRISM to GitHub Pages → Run workflow**，选择 `main` 后运行。
4. 等待 `build` 和 `deploy` 都显示绿色对勾，然后访问 `https://liuhtbupt.github.io/`。

新站成功上线前，旧 `master` 分支不要删除。部署失败时，打开 **Actions → Deploy PRISM to GitHub Pages**，进入失败记录查看标红步骤。项目已经包含部署工作流，不要在 GitHub 重新创建 Pages 工作流。

## 文件对应关系

| 要修改的内容 | 英文文件 | 中文文件 |
| --- | --- | --- |
| 姓名、职称、学校、链接、导航 | `content/config.toml` | `content_zh/config.toml` |
| 首页栏目和研究方向 | `content/about.toml` | `content_zh/about.toml` |
| Biography | `content/bio.md` | `content_zh/bio.md` |
| News | `content/news.toml` | `content_zh/news.toml` |
| 论文 | `content/publications.bib` | 中英文共用 |
| 教育经历 | `content/education.toml` | `content_zh/education.toml` |
| 奖励 | `content/awards.toml` | `content_zh/awards.toml` |
| 专利 | `content/patents.toml` | `content_zh/patents.toml` |
| 学术服务 | `content/services.toml` | `content_zh/services.toml` |
| 头像 | `public/liuhaotian.png` | 中英文共用 |
| 论文缩略图 | `public/papers/` | 中英文共用 |

## 直接在 GitHub 网页修改

1. 打开 GitHub 上的网站仓库。
2. 找到要修改的文件。
3. 点击右上角铅笔图标 **Edit this file**。
4. 修改内容；Markdown 文件可以点击 **Preview** 预览。
5. 点击 **Commit changes** 保存。小改动可以直接提交到 `main`；论文较多或改动较大时，建议新建分支和 Pull Request。
6. 打开仓库的 **Actions** 页面，等待 `Deploy PRISM to GitHub Pages` 变成绿色。
7. 刷新 `https://liuhtbupt.github.io` 查看新版本。

需要同时修改多个文件时，在仓库首页按键盘上的 `.`，打开 GitHub 网页版编辑器；修改完成后在左侧 **Source Control** 中填写说明并提交。上传论文图片时，进入 `public/papers/`，点击 **Add file → Upload files**，并确保图片文件名与 `publications.bib` 的 `preview` 完全一致。原始 PDF 不要上传到 GitHub。

## 在本地修改后推送

每次开始修改前先同步线上版本：

```powershell
cd "C:\Users\Haotian Liu\website-migration\new-website"
git pull --rebase origin main
```

修改完成后执行：

```powershell
npm run build
git status
git add .
git commit -m "Update website content"
git push
```

`git push` 成功后会自动触发部署，不要手工上传 `out`、`.next` 或 `node_modules`。

## 添加一条动态

在英文 `content/news.toml` 和中文 `content_zh/news.toml` 顶部各加入一段：

```toml
[[news]]
date = "2026-08-21"
content = "Our new paper was accepted by **Conference Name**."
```

```toml
[[news]]
date = "2026-08-21"
content = "我们的新论文被 **会议名称** 录用。"
```

动态支持 Markdown 超链接。写成 `[显示文字](https://example.com)` 后，网页只显示“显示文字”，点击会在新标签页打开链接；不要直接把长网址贴在正文中。

## 添加论文

把正式 BibTeX 追加到 `content/publications.bib`。作者顺序必须与论文一致，只在通讯作者姓名后添加 `*`：

```bibtex
@article{liu2026shortkey,
  title = {论文英文标题},
  author = {Haotian Liu and Coauthor Name*},
  journal = {期刊名称},
  year = {2026},
  cas_zone = {1},
  cas_top = {true},
  cas_year = {2025},
  jcr_quartile = {Q1},
  jcr_year = {2025},
  impact_factor = {10.7},
  impact_factor_year = {2025},
  month = aug,
  doi = {10.xxxx/xxxxx},
  url = {https://example.com/paper},
  abstract = {论文正式英文摘要},
  preview = {liu2026shortkey.jpg},
  keywords = {Integrated Sensing and Communication}
}
```

相应图片放到 `public/papers/liu2026shortkey.jpg`。建议使用横向图片，比例约为 4:3 或 16:9。

**把研究示意图换成论文原图**

目前多卫星跳波束、智能工厂链路预测、悬停无人机检测三篇分别使用 `fan2026beam`、`shi2026vision`、`wei2026sparsemask` 作为文件名开头。把原图放进 `public/papers/`，例如 `fan2026beam.jpg`，再在 `content/publications.bib` 中把对应的 `preview = {fan2026beam.schematic.svg},` 改为 `preview = {fan2026beam.jpg},`。中英文页面只给以 `.schematic.svg` 结尾的图片加“研究示意图”标注。只换一张时请直接改文件和字段，批量提图会覆盖已有的同名 JPG。

`wang2026task.jpg` 使用 [Wang 等人在 Electronics 发表的论文图 1](https://www.mdpi.com/2079-9292/15/21/5000#fig1-electronics-15-05000)，保留出版社原图。字段 `preview_cc_by` 用于显示作者、图号及 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。若换图，请同步核对署名和许可。

网站构建时不会联网抓图。把 PDF 放入 `source-pdfs/` 后，可在本地运行 `python scripts/extract-pdf-previews.py`。脚本优先截取 Figure 1，找不到时使用论文首页，并把图片保存到 `public/papers/`。请查看 `tmp/pdfs/preview-contact-sheet.jpg` 核对截图，需要调整时可以直接替换同名 JPG。没有配置 `preview` 时，网站展示文字条目。暂缺正式摘要时可填写 `summary`，页面会标明“研究概述”，日后补上 `abstract` 后优先显示正式摘要。

字段说明：

- `doi`：显示 DOI 按钮。
- `abstract`：显示可展开的“摘要”按钮。
- `preview`：显示论文缩略图。
- `selected = {true}`：将论文加入首页“精选论文”。
- `selected_order`：控制精选论文的显示顺序，数字越小越靠前。
- `student_first = {true}`：把论文加入“学生一作”筛选；此字段只用于网站筛选，不会显示在复制出的 BibTeX 中。
- `note = {Popular Paper}`：在论文卡片上显示“热门论文”标签；如果文章自发表以来持续入选热门文章，可写成 `note = {Popular Article since publication}`。多个其他标签也可以使用自定义字段 `badges = {标签一; 标签二}`，用英文分号分隔。
- `citations = {12}`：显示该论文在 Google Scholar 中的引用次数；未被引用时填写 `0`。引用数会持续变化，应以本人 Google Scholar 主页为准定期更新。此字段不会混入访客复制的标准 BibTeX。

- `cas_zone`、`cas_top`、`cas_year`：分别填写中科院大类分区、是否为 Top 期刊及采用的分区版本年份。
- `jcr_quartile`、`jcr_year`：填写 JCR 分区及采用的版本年份，例如 `Q1` 和 `2025`。
- `impact_factor`、`impact_factor_year`：填写影响因子及采用的版本年份。以上评价字段会显示在论文卡片右下角，但不会混入访客复制的标准 BibTeX。

期刊评价指标不能只按期刊名称永久固定：同一期刊在不同年份可能升区或降区。新增论文时应按论文采用的评价版本逐项填写；不属于 SCI/JCR 的中文期刊、尚无 JIF 的杂志及会议论文不要强行填写这些字段。

“第一作者”会根据作者列表中刘浩田是否排在第一位自动判断；“通信作者”会根据刘浩田姓名后的 `*` 自动判断。杂志类型会自动识别名称中带有 `Magazine` 的期刊，以及 `IEEE Wireless Communications`。

DOI 通常可以根据论文标题从 Crossref 或出版社页面自动核验，不必每篇手输。有本地 PDF 时，运行 `python scripts/extract-pdf-abstracts.py` 可批量读取正式英文摘要并写入 BibTeX；特殊排版仍需核对。论文真实配图可由预览脚本批量提取，再根据联系表人工确认。

如果要批量处理 PDF，请把文件放入 `new-website/source-pdfs/`，并使用论文的 BibTeX 标识命名，例如 `liu2026wctnet.pdf`。这个目录仅作为本地提取源，不会显示在网站上，也不会提交到 GitHub。依次执行下面三条命令：

```powershell
python scripts/extract-pdf-abstracts.py
python scripts/extract-pdf-previews.py
npm run build
```

处理后，正式摘要会写入 `content/publications.bib`，缩略图会放入 `public/papers/`，并自动补上对应的 `preview` 字段。`tmp/pdfs/` 只保存检查用的中间文件，已被 Git 忽略。

## 添加学术服务

双击 `update-website.cmd`，选 `8`。只填写已经确认的任职。每次添加一条，无需联网。

| 类别 | 填写内容 |
|---|---|
| `1` 期刊审稿 | 填期刊英文全称，同一期刊审过多篇只列一次 |
| `2` 会议审稿 | 填会议名称和年份，例如 `IEEE WCNC 2027`（仅为示例） |
| `3` TPC 成员 | 正式担任技术程序委员会成员时使用，填写会议名称和年份 |
| `4` Workshop 联合主席 | 填写含年份的会议及 Workshop 名称 |

中文名称留空时沿用英文。官网链接可留空，只填公开页面，不要粘贴审稿邀请、稿件信息或个人登录链接。核对预览后输入 `Y` 同步保存到 `content/services.toml` 和 `content_zh/services.toml`，直接回车取消。工具按类别追加编号，首次添加会议审稿时会创建对应分组。同一类别下相同名称会提示重复，不同年份或不同身份可分别记录。缩写与全称不一定能自动匹配，建议沿用已有写法。

需要发布时再运行工具，按上面的第 3 步操作。若要更正名称或删除记录，在两份文件中同时修改对应的编号行，并保证序号连续。

## 添加奖励、专利或教育经历

在对应 TOML 文件中复制一个现有的 `[[items]]` 区块，粘贴到合适位置，再修改：

```toml
[[items]]
title = "奖项名称"
subtitle = "颁发单位"
date = "2026年8月"
level = "国家级"
content = "必要的补充说明。"
```

建议统一使用以下奖项级别：`国际级`、`国家级`、`省部级`、`校级`、`学会/会议级`。无法准确判断时留空，不要为了好看而提高等级。

奖励总数会根据 `[[items]]` 自动统计，奖励页的类型筛选会根据每项的 `level` 自动生成；新增一种级别后无需修改页面代码。

专利页会从 `subtitle` 按顺序读取发明人：中文版用 `、` 分隔，英文版用英文逗号分隔。`highlight_name` 控制黄色高亮姓名；“第一作者”会自动判断该姓名是否排在第一位。如果刘浩田是排除前列教师后的第一位学生发明人，请在该专利的中英文 `[[items]]` 中都添加 `student_first = true`，该专利就会进入“学生一作”筛选。不要仅因刘浩田出现在发明人名单中就标记为学生一作。

## 点赞和访问量

- 点赞按钮目前记录在访问者自己的浏览器中，适合作为轻量互动，但不是所有访客共享的总点赞数。
- 网站只显示一个“访问量”，沿用旧网站的 `busuanzi_value_site_pv` 计数方式和 Vercount 脚本，不再同时显示访客数。
- 访问量和点赞位于首页姓名、单位下方。只有正式域名 `liuhtbupt.github.io` 加载 Vercount。预览或统计未返回时显示 `—`，不代表历史数据归零。
- 爱心沿用 `haotian-website-user-liked`，在同一浏览器、同一域名下保留原来的点赞状态。切换浏览器或本地预览时，点赞状态各自独立。
- 如果以后需要“所有人共享的总点赞数”、后台数据和反作弊，需要再接入 Supabase、Cloudflare D1 或其他数据库服务；GitHub Pages 自身不能保存动态点赞数据。

论文总数由 `content/publications.bib` 的记录数自动计算；专利总数由中英文 `patents.toml` 中的 `[[items]]` 数量自动计算。添加或删除记录后，无需手工修改页面上的总数。

论文会根据 BibTeX 中的 `year` 和 `month` 自动按时间倒序排列；专利会根据 `date` 自动识别中文或英文日期并按时间倒序排列。新增记录时不需要手工移动到列表顶部，但日期应尽量填写完整。

## 一条命令同步论文引用和专利

在 PowerShell 中执行下面的命令。这台电脑已有 Python、curl、Beautiful Soup 4 和 tomlkit。换电脑时准备 Python 3.10 及以上版本和 curl，再执行 `python -m pip install beautifulsoup4 tomlkit`。

```powershell
Set-Location "$HOME\website-migration\new-website"
python -X utf8 scripts/sync-scholar.py --proxy http://127.0.0.1:7890 --apply
```

去掉 `--apply` 可预览。加 `--patents-only` 只更新专利，加 `--scholar-only` 只核对论文。两项任务独立运行，某个来源失败时会明确报错，另一项仍可写入。运行后用 `git diff -- content content_zh` 查看改动。脚本只改本地文件，未设置自动推送或定时发布。

### 专利

脚本通过 [Google Patents 公开检索](https://patents.google.com/?inventor=刘浩田&assignee=北京邮电大学&country=CN) 查询已公开的中国发明专利，按申请号去重。网站按申请日排序。脚本核对发明人、原申请人及新记录的合作者，核对通过后同时更新 `content_zh/patents.toml` 和 `content/patents.toml`。有对应的授权公告并核对通过后才将公开号升级为授权公告号。它不会删除未检索到的记录、覆盖手改姓名或修改首页授权数。

查看 `tmp/patents-review.txt` 确认新增项、姓名差异和需要补充的英文名。英文名优先复用网站现有对应关系，新名字可在 `publication-monitor.json` 的 `patents.name_overrides` 里按已有格式补一次，再运行脚本。新记录中，排在本人前面的人全部在 `teachers` 名单中且至少有一人时才自动标记学生一作。请核对英文题名和作者身份。若手改了 `content` 的格式，后续公告变化会列在报告中，需手工确认。

该检索依赖公开网页，可能遇到验证、页面变动或收录延迟。检索结果为空、超过一页或详情校验失败时停止专利写入。未公开申请、其他机构和国外申请需另行核对。法律状态请以国家知识产权局的登记和公告为准。

### 论文

脚本读取 `publication-monitor.json` 里的公开作者 ID，按标题匹配论文并更新 `content/publications.bib` 的单篇引用数。中英文页面共用 `content/scholar.json`，包括同步日期、总引用、h-index、i10-index 和每年被引次数。省略 `--apply` 只生成核对报告。能直连时可以省略 `--proxy http://127.0.0.1:7890`。遇到验证、作者 ID 不符、列表不完整、已收录论文匹配不唯一、快照过旧或引用下降时，脚本会停止该来源的写入。

论文页的年度趋势默认折叠。发文量按本站全部 BibTeX 记录的 `year` 自动分组，筛选时保持不变。年度引用来自 Scholar 主页柱状图，表示该年收到的引用。总引用和两个指数读取“总计”列。两处数字如有差异，各自保留原值。

若网络访问受限，可在浏览器中打开自己的公开主页，展开全部论文，将网页保存为 `tmp/scholar.html`。把下面的日期替换成保存当天的日期。

```powershell
python -X utf8 scripts/sync-scholar.py --scholar-only --input tmp/scholar.html --date 2026-12-20 --apply
```

新增候选的标题、作者、出处和详情链接见 `tmp/scholar-review.txt`。对照出版社页面核对 DOI 和作者，确认未重复收录后，按上文“添加论文”复制正式 BibTeX，再选 `2`。同一工作有预印本和正式版时只保留一条，报告中的候选不会自动发布。两个核对报告都留在本地。

## 首页简介与动态

中英文 `about.toml` 中的 `summary` 是首页短简介，`bio.md` 是展开后的完整简介。完整简介里的 `{total}`、`{transactions}`、`{popular}` 由论文库计算。授权专利数 `{grantedPatents}` 由 `content/about.toml` 的 `granted_patents` 统一设置。专利申请总数另计。

中英文 `news.toml` 里可以给每条动态加 `kind`，可选 `talk`（报告）、`media`（报道）、`honor`（荣誉）或 `paper`（论文）。图片使用 `image` 和 `image_alt`，证书额外设置 `attachment = "certificate"`。动态按日期倒序，手机端（宽度小于 640 像素）默认最多显示 3 条，其余屏幕默认显示 5 条，后者由两份 `about.toml` 新闻区块中的 `limit` 控制。

## 自动发现新论文并提醒上传 PDF

网站仓库包含 `Weekly publication monitor` 自动任务。网站正式上传 GitHub 后，它会在每周一北京时间 10:17 运行，也可以在 GitHub 的 **Actions → Weekly publication monitor → Run workflow** 中手动检查。

Google Scholar 官方不提供稳定的批量访问接口，并明确限制自动抓取，因此自动任务不会直接爬取 Scholar 页面。它会使用 `publication-monitor.json` 中的姓名、ORCID、学校、研究方向和常见合作者，通过 Crossref 检查候选论文，再与 `content/publications.bib` 中已有标题和 DOI 去重。Google Scholar 主页链接会附在提醒中，方便本人最终核对。

检测到候选论文后，GitHub 会：

1. 创建或更新标题为“检测到新论文：请核对并上传 PDF”的 Issue。
2. 将 Issue 指派给仓库所有者，并列出题目、作者、期刊/会议、DOI 和建议的 PDF 文件名。元数据足够时会附上 BibTeX 草稿。请核对作者是否齐全、通讯作者标记和引用数后再复制到论文库。
3. 等待本人把 PDF 放入 `source-pdfs/`。PDF 不会被提交到 GitHub。
4. 按“添加论文”一节填写 BibTeX、摘要和配图。需要时可使用本地提图脚本。
5. 当候选论文已经加入 `publications.bib` 后，下一次检查会自动关闭提醒。

首次启用时，请确认 GitHub 仓库的 **Settings → General → Features → Issues** 已开启，并在个人 GitHub 通知设置中允许接收被指派 Issue 的邮件。自动任务只生成候选提醒，不会未经确认直接把可能属于同名作者的论文发布到网站。

## 在 VS Code 本地修改

在 `new-website` 目录执行：

```bash
git pull
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。修改完成后执行：

```bash
npm run build
git add content content_zh public
git commit -m "更新论文和近期动态"
git push
```

如果还修改了程序或自动部署文件，应先在 VS Code 的 Source Control 中检查全部差异，再决定是否使用 `git add .`。

## 第一次连接 GitHub

当前 `new-website` 已经初始化为本地 `main` 仓库，但尚未提交和连接远程仓库。正式替换旧网站前，先在 GitHub 上为旧仓库建立备份分支或下载 ZIP 备份。确认新站内容后再执行：

```bash
git add .
git commit -m "将个人网站迁移到 PRISM"
git remote add origin https://github.com/liuhtbupt/liuhtbupt.github.io.git
git push --force-with-lease origin main
```

最后一条命令会替换远程分支内容，必须在旧站完成备份、本人确认新站无误之后执行。随后在 GitHub 中将 **Settings → Pages → Build and deployment → Source** 设置成 **GitHub Actions**。
