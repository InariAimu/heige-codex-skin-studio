# Windows 跨电脑迁移、主题恢复与 ACL 修复

本文用于把当前仓库复制到另一台 Windows 电脑，并恢复仓库中的主题和界面定制。重点处理以下问题：

- `LOCK_PERMISSIONS: Windows state root ACL is not private`
- Codex 安装位置在不同电脑上发生变化
- 仓库主题已复制，但稳定安装副本仍是旧版本
- 修改 CSS 后重复运行 `apply.ps1`，当前窗口仍保留旧样式
- 如何恢复 `castorice-dark`、`cyrene-light` 及当前公共界面样式

## 1. 哪些内容可以复制

应复制完整的当前工作树，至少包括：

- `src/`
- `scripts/`
- `themes/`
- `assets/`
- `package.json`
- `test/`
- 本文档

当前定制的关键文件包括：

- `themes/castorice-dark/`
- `themes/cyrene-light/`
- `themes/denia-dark/`
- `src/skin-css.mjs`
- `src/skin-menu.mjs`
- `src/theme-schema.mjs`
- `src/injector.mjs`
- `test/skin-css.test.mjs`

如果使用 Git 迁移，必须先提交并推送当前改动。单纯在另一台电脑重新克隆远程仓库，不会带上尚未提交的主题或 CSS。也可以直接压缩当前工作目录再复制。

不要从旧电脑复制以下目录到新电脑：

```text
%APPDATA%\HeiGeCodexSkinStudio
%USERPROFILE%\.codex\heige-codex-skin-studio
```

第一个目录保存运行状态、锁、日志和用户主题库，其 ACL 绑定旧电脑上的用户 SID；跨电脑复制很容易触发 `LOCK_PERMISSIONS`。第二个目录是安装脚本生成的稳定安装副本，应在新电脑上重新安装，避免残留旧路径和旧快捷方式。

## 2. 新电脑前置条件

1. 安装并至少启动一次 Codex Desktop。
2. 使用准备长期运行 Codex 的同一个普通 Windows 用户执行后续命令。
3. 不要在一个账户安装，再换另一个账户运行。
4. 独立安装版通常会自带可用 Node 运行时；Microsoft Store/MSIX 版如果需要系统 Node，要求 Node.js 22 或更高版本。
5. 默认 CDP 端口是 `9341`。如被其他程序占用，应统一使用其他端口执行所有入口。

本项目会自动识别 Codex 安装位置，不要把旧电脑路径写死到脚本。以下独立安装版路径只是常见示例：

```text
%LOCALAPPDATA%\Codex\versions\current\ChatGPT.exe
```

## 3. 推荐迁移流程

在普通 PowerShell 窗口中执行。先把 `$repoRoot` 改成新电脑上的实际仓库路径：

```powershell
$repoRoot = 'D:\Tools\heige-codex-skin-studio'
$repoRoot = (Resolve-Path -LiteralPath $repoRoot).Path
Set-Location -LiteralPath $repoRoot
```

如果文件来自浏览器下载的 ZIP，并被 Windows 标记为来自互联网，可只对该仓库解除阻止：

```powershell
Get-ChildItem -LiteralPath $repoRoot -Recurse -File | Unblock-File
```

安装当前工作树，但先不自动应用默认主题：

```powershell
& "$repoRoot\scripts\windows\install.ps1" -SkipApply
```

默认稳定安装位置为：

```text
%USERPROFILE%\.codex\heige-codex-skin-studio
```

从稳定安装副本应用 Castorice 主题：

```powershell
$studioRoot = Join-Path $env:USERPROFILE '.codex\heige-codex-skin-studio'
& "$studioRoot\scripts\windows\apply.ps1" -Theme castorice-dark
```

应用 Cyrene 主题时使用：

```powershell
& "$studioRoot\scripts\windows\apply.ps1" -Theme cyrene-light
```

`apply.ps1` 只保证当前会话生效，不会自行开启常驻。需要下次启动自动恢复时，在 Codex 的主题入口中手动打开“皮肤常驻”开关。

## 4. 当前仓库会恢复的公共界面配置

这些配置位于 `src/skin-css.mjs`，安装当前工作树后会随所有主题生效：

- 根背景左侧渐变使用主题表面色 80% 透明混合。
- 左侧栏自身完全透明，不再重复覆盖根背景渐变。
- 环境信息圆角卡片使用主题表面色 90% 与强调色 18% 边框。
- 环境信息外层定位容器保持透明。
- 阅读增强继续使用主题表面色 90%。
- `castorice-dark` 通过 `copy.tagline` 显示 `Castorice`，并通过 `copy.taglineFont: "gabriola"` 使用 Gabriola 字体预设。
- `denia-dark` 通过 `copy.tagline` 显示 `Denia`，通过相同的 `gabriola` 预设使用 Gabriola；文字由主题粉色强调色渐变到紫色辅助色。
- `copy.taglineFont` 只接受框架内置的安全预设；当前支持 `handwriting`（默认）和 `gabriola`。目标电脑缺少 Gabriola 时会依次回退到 Segoe Script、Brush Script MT 和通用手写字体。
- `denia-dark` 在输入框底部显示透明 idle/working 状态条；`theme.json` 的 `composerIndicator.enabled` 可显式开关显示。存在原生“停止/Stop”按钮时切换为 working，并使用左右严格对称的 CSS 频谱柱动画；原生 context window 百分比显示在图片中央的短进度条中。
- 状态条的充能槽读取 Codex 原生“上下文用量：N%”，使用输入框局部 `MutationObserver` 更新，不轮询、不聚焦窗口。

这些属于仓库代码和主题清单，不依赖旧电脑的 AppData 状态。

## 5. 修改仓库后重新同步稳定安装副本

在新电脑上继续修改主题或 `src/skin-css.mjs` 后，应重新运行安装脚本，把整个当前工作树事务性同步到稳定安装目录：

```powershell
Set-Location -LiteralPath $repoRoot
& "$repoRoot\scripts\windows\install.ps1" -SkipApply
```

如果 Codex 当前窗口已经注入同名主题，快速应用可能判断为幂等并跳过重复注入。先暂停实时皮肤，再重新应用即可强制当前窗口读取新 CSS：

```powershell
& "$studioRoot\scripts\windows\pause.ps1"
& "$studioRoot\scripts\windows\apply.ps1" -Theme castorice-dark
```

该过程不会修改 Codex 的 `app.asar` 或应用二进制。

## 6. ACL 的安全模型

Windows 状态目录固定为：

```text
%APPDATA%\HeiGeCodexSkinStudio
```

框架要求该目录满足严格 ACL：

- 所有者是当前 Windows 用户 SID。
- 禁止继承父目录 ACL。
- 只有当前用户一条显式 Allow 规则。
- 当前用户拥有 FullControl。
- 目录规则向子目录和文件继承。
- 目录不是符号链接、junction 或其他 reparse point。

这是安全要求，不应通过删除检查或放宽为 `Users`、`Everyone` 可写来绕过。

## 7. 遇到 `LOCK_PERMISSIONS` 时的首选处理

新电脑若曾运行过旧版 Studio、从备份恢复过 AppData，或把状态目录从另一账户复制过来，可能出现：

```text
LOCK_PERMISSIONS: Windows state root ACL is not private
```

首选做法是：

1. 完全关闭 Codex。
2. 在任务计划程序中停止 `HeiGe Codex Skin Studio Controller`（如果存在）。
3. 确认没有 Studio 安装或应用命令仍在运行。
4. 使用下文脚本修复准确的状态目录 ACL。
5. 重新运行 `apply.ps1`。

不要使用管理员账户替另一个普通账户修 ACL；ACL 必须属于最终运行 Codex 的账户。

## 8. 原地修复状态目录 ACL

以下脚本只允许操作 `%APPDATA%` 下名称精确为 `HeiGeCodexSkinStudio` 的目录。它不会删除状态文件，但会把目录 ACL 收紧为框架要求的“仅当前用户”。

```powershell
$stateParent = [IO.Path]::GetFullPath($env:APPDATA)
$stateRoot = [IO.Path]::GetFullPath((Join-Path $stateParent 'HeiGeCodexSkinStudio'))
$expectedRoot = Join-Path $stateParent 'HeiGeCodexSkinStudio'

if (-not $stateRoot.Equals($expectedRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw "拒绝处理非预期目录：$stateRoot"
}

if (-not (Test-Path -LiteralPath $stateRoot -PathType Container)) {
    New-Item -ItemType Directory -Path $stateRoot | Out-Null
}

$item = Get-Item -LiteralPath $stateRoot -Force
if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
    throw "状态目录是 reparse point，拒绝修改：$stateRoot"
}

$currentSid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = New-Object Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true, $false)
$acl.SetOwner($currentSid)

$inheritance = [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
               [Security.AccessControl.InheritanceFlags]::ObjectInherit
$rule = New-Object Security.AccessControl.FileSystemAccessRule -ArgumentList @(
    $currentSid,
    [Security.AccessControl.FileSystemRights]::FullControl,
    $inheritance,
    [Security.AccessControl.PropagationFlags]::None,
    [Security.AccessControl.AccessControlType]::Allow
)
$acl.AddAccessRule($rule) | Out-Null
Set-Acl -LiteralPath $stateRoot -AclObject $acl
```

修复后验证：

```powershell
$observed = Get-Acl -LiteralPath $stateRoot
$ownerSid = ([Security.Principal.NTAccount]$observed.Owner).Translate(
    [Security.Principal.SecurityIdentifier]
)
$rules = @($observed.GetAccessRules(
    $true,
    $false,
    [Security.Principal.SecurityIdentifier]
))

$private = $observed.AreAccessRulesProtected -and
           $ownerSid.Value -eq $currentSid.Value -and
           $rules.Count -eq 1 -and
           $rules[0].IdentityReference.Value -eq $currentSid.Value -and
           $rules[0].AccessControlType -eq [Security.AccessControl.AccessControlType]::Allow -and
           $rules[0].InheritanceFlags -eq $inheritance -and
           $rules[0].PropagationFlags -eq [Security.AccessControl.PropagationFlags]::None -and
           (($rules[0].FileSystemRights -band [Security.AccessControl.FileSystemRights]::FullControl) -eq
             [Security.AccessControl.FileSystemRights]::FullControl)

if (-not $private) {
    throw 'ACL 验证失败：状态目录仍不是仅当前用户可写'
}

Get-Acl -LiteralPath $stateRoot | Format-List Owner,AreAccessRulesProtected,Access
```

验证成功后重新应用：

```powershell
& "$studioRoot\scripts\windows\apply.ps1" -Theme castorice-dark
```

## 9. 状态文件本身仍损坏时的可恢复重置

如果目录 ACL 已正确，但旧 `state.json`、锁目录或临时文件仍报权限/格式错误，可以把整个状态目录改名备份，再创建一个全新的私有目录。此操作会清除当前活动主题、常驻开关、随机主题和用户上传主题的运行状态，但仓库内置主题不会丢失。

操作前必须关闭 Codex 并停止 Studio 控制器。确认 `$stateRoot` 已通过上一节的精确路径检查后执行：

```powershell
$backupRoot = "$stateRoot.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Move-Item -LiteralPath $stateRoot -Destination $backupRoot
New-Item -ItemType Directory -Path $stateRoot | Out-Null
```

然后重新执行上一节的 ACL 设置脚本，再运行：

```powershell
& "$studioRoot\scripts\windows\apply.ps1" -Theme castorice-dark
```

备份目录不会自动删除；确认新状态正常后再由用户自行决定是否保留。用户上传主题位于备份目录的 `themes` 子目录，可按需单独检查，不要把整个旧状态目录及 ACL 原样复制回去。

## 10. 验证迁移结果

至少检查以下项目：

1. `apply.ps1` 输出调试端口 `9341` 已就绪或可直接注入。
2. 主题中心能看到 `castorice-dark`、`cyrene-light` 和 `denia-dark`。
3. `castorice-dark` 背景为镜像裁剪后的 1600×900 图。
4. 左上角以 Gabriola 字体显示 `Castorice`，下拉箭头仍可点击。
5. 左侧栏透明，背景渐变连续。
6. 环境信息圆角卡片使用主题半透明表面，而不是给外层矩形容器上色。
7. 阅读增强开关正常。
8. 如需常驻，开关变为“已开启”，且任务计划程序存在 HeiGe 控制器任务。

可用以下命令查看当前会话状态；独立安装版通常可使用 Codex 自带 Node：

```powershell
$codexNode = Join-Path $env:LOCALAPPDATA 'Codex\versions\current\resources\cua_node\bin\node.exe'
if (Test-Path -LiteralPath $codexNode -PathType Leaf) {
    & $codexNode "$studioRoot\src\cli.mjs" status --port 9341
}
```

应看到 `installed: true`，且 `themeId` 为 `castorice-dark`。

## 11. 常见问题

### 提示 `not-running`

这是自检状态，不一定是错误。`apply.ps1` 会尝试以 CDP 模式启动 Codex。如果已有普通 Codex 实例残留并吞掉调试参数，先使用稳定安装副本中的 `close-codex.ps1` 完整退出，再重新应用。

```powershell
& "$studioRoot\scripts\windows\close-codex.ps1"
& "$studioRoot\scripts\windows\apply.ps1" -Theme castorice-dark
```

### 端口 9341 已开放但主题未更新

当前窗口可能已经注入同名主题，幂等快速路径不会重复写入相同主题。使用 `pause.ps1` 后重新应用，或完整重启 Codex。

### 看到两次 Codex 重启

通常是首次注入失败后自动重试。先解决日志中的第一个明确错误；如果是 `LOCK_PERMISSIONS`，不要反复重启，先修复状态目录 ACL。

### 安装后主题缺失

确认主题同时存在于复制过来的仓库和稳定安装副本：

```powershell
Test-Path -LiteralPath "$repoRoot\themes\castorice-dark\theme.json"
Test-Path -LiteralPath "$studioRoot\themes\castorice-dark\theme.json"
```

若第二项为 `False`，重新运行 `install.ps1 -SkipApply`。

### 从另一台电脑复制 AppData 后失败

不要尝试给 `Everyone` 或 `Users` 增加写权限。把旧状态目录改名备份，在新电脑上创建当前用户自己的私有状态目录，然后重新应用仓库主题。

## 12. 安全与回滚

- 本项目通过本机回环 CDP 注入，不修改 Codex 二进制、签名或 `app.asar`。
- CDP 端口没有独立认证，只应绑定 `127.0.0.1`。
- ACL 修复只能针对经过精确验证的 `%APPDATA%\HeiGeCodexSkinStudio`。
- 不要递归删除 `%APPDATA%`、用户目录、`.codex` 根目录或仓库根目录。
- 临时停用皮肤使用 `pause.ps1`。
- 恢复原生界面并关闭常驻使用 `restore.ps1`。
- 彻底卸载使用 `scripts\windows\uninstall.ps1`，不要手工删除一半安装文件。
