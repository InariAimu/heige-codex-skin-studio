$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "TestHelpers.ps1")
. (Join-Path $PSScriptRoot "..\..\scripts\windows\lib\common.ps1")

$testRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("HeiGe Launcher 中文 " + [guid]::NewGuid().ToString("N"))
$installRoot = Join-Path $testRoot "Codex\versions\26.917.6896.0"
$currentPath = Join-Path $testRoot "Codex\versions\current"
$exe = Join-Path $installRoot "ChatGPT.exe"
$cli = Join-Path $installRoot "resources\codex.exe"
$originalLocalAppData = $env:LOCALAPPDATA
$originalCli = $env:CODEX_CLI_PATH
$originalSparkle = $env:CODEX_SPARKLE_ENABLED
New-Item -ItemType Directory -Path (Split-Path $cli -Parent) -Force | Out-Null
New-Item -ItemType File -Path $exe, $cli -Force | Out-Null
$app = [pscustomobject]@{ Kind = "Win32"; ExecutablePath = $exe; InstallPath = $installRoot }

try {
    $env:CODEX_CLI_PATH = "C:\stale-version\codex.exe"
    $env:CODEX_SPARKLE_ENABLED = "true"

    Test-Case "Native Win32 launch gives only the child its bundled CLI and disables Sparkle" {
        $script:LaunchInfo = $null
        Start-CodexNative -AppInfo $app -StartProvider {
            param($Path, $Arguments, $Info)
            Assert-Equal $exe $Path
            Assert-Equal @() @($Arguments)
            $script:LaunchInfo = $Info
        } | Out-Null
        Assert-Equal $exe $script:LaunchInfo.FileName
        Assert-Equal $installRoot $script:LaunchInfo.WorkingDirectory
        Assert-False $script:LaunchInfo.UseShellExecute
        Assert-Equal "" $script:LaunchInfo.Arguments
        Assert-Equal $cli $script:LaunchInfo.EnvironmentVariables["CODEX_CLI_PATH"]
        Assert-Equal "false" $script:LaunchInfo.EnvironmentVariables["CODEX_SPARKLE_ENABLED"]
        Assert-Equal "C:\stale-version\codex.exe" $env:CODEX_CLI_PATH
        Assert-Equal "true" $env:CODEX_SPARKLE_ENABLED

        # 真正启动无窗口子进程，验证 Windows 环境传递，不启动/关闭用户的 Codex。
        $script:LaunchInfo.FileName = Join-Path $PSHOME $(if ($PSVersionTable.PSEdition -eq "Core") { "pwsh.exe" } else { "powershell.exe" })
        $probe = '[Console]::Out.Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($env:CODEX_CLI_PATH + "|" + $env:CODEX_SPARKLE_ENABLED)))'
        $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($probe))
        $script:LaunchInfo.Arguments = "-NoLogo -NoProfile -NonInteractive -EncodedCommand $encoded"
        $script:LaunchInfo.CreateNoWindow = $true
        $script:LaunchInfo.RedirectStandardOutput = $true
        $child = [Diagnostics.Process]::Start($script:LaunchInfo)
        try {
            Assert-True ($child.WaitForExit(15000)) "environment probe timed out"
            $observed = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($child.StandardOutput.ReadToEnd()))
            Assert-Equal ($cli + "|false") $observed
            Assert-Equal 0 $child.ExitCode
        } finally {
            if (-not $child.HasExited) { $child.Kill() }
            $child.Dispose()
        }
    }

    Test-Case "CDP launch uses the same compatibility environment and preserves loopback flags" {
        $script:Launched = $false
        function Test-CdpEndpoint { param($Port) return $script:Launched }
        function Assert-HeiGeCdpPortAvailable { param($Port) }
        function Get-RunningCodex { param($AppInfo) return @() }
        function Get-CdpOwner { param($Port, $App) }
        function Wait-HeiGeCodexMainRenderer { param($Port, $AppInfo, $SleepProvider, $MainRendererProvider, $ShowWindowProvider) }
        Start-CodexWithCdp -AppInfo $app -Port 9456 -StartProvider {
            param($Path, $Arguments, $Info)
            Assert-Equal $exe $Path
            Assert-Equal @("--remote-debugging-address=127.0.0.1", "--remote-debugging-port=9456") $Arguments
            Assert-Equal "--remote-debugging-address=127.0.0.1 --remote-debugging-port=9456" $Info.Arguments
            Assert-Equal $cli $Info.EnvironmentVariables["CODEX_CLI_PATH"]
            Assert-Equal "false" $Info.EnvironmentVariables["CODEX_SPARKLE_ENABLED"]
            $script:Launched = $true
        }
        Assert-True $script:Launched
    }

    Test-Case "A failed launch preserves the parent environment" {
        Assert-Throws {
            Start-CodexNative -AppInfo $app -StartProvider { throw "launch failed" }
        } "launch failed"
        Assert-Equal "C:\stale-version\codex.exe" $env:CODEX_CLI_PATH
        Assert-Equal "true" $env:CODEX_SPARKLE_ENABLED
    }

    Test-Case "Store aliases and AUMID activation retain their original launch behavior" {
        $aliasApp = [pscustomobject]@{ Kind = "StoreAlias"; ExecutablePath = $exe; InstallPath = $installRoot }
        Start-CodexNative -AppInfo $aliasApp -StartProvider {
            param($Path, $Arguments, $Info)
            Assert-Equal $exe $Path
            Assert-Equal $null $Info
        } | Out-Null
        Start-CodexNative -AppInfo ([pscustomobject]@{ Kind = "StoreAumid"; Aumid = "OpenAI.Codex_test!App" }) -ActivationProvider {
            param($Aumid, $Arguments)
            Assert-Equal "OpenAI.Codex_test!App" $Aumid
            Assert-Equal "" $Arguments
        } | Out-Null
    }

    Test-Case "Win32 installs without a bundled CLI keep the legacy launch path" {
        $legacyExe = Join-Path $testRoot "Codex.exe"
        New-Item -ItemType File -Path $legacyExe -Force | Out-Null
        Start-CodexNative -AppInfo ([pscustomobject]@{ Kind = "Win32"; ExecutablePath = $legacyExe }) -StartProvider {
            param($Path, $Arguments, $Info)
            Assert-Equal $legacyExe $Path
            Assert-Equal $null $Info
        } | Out-Null
    }

    Test-Case "Discovery follows versions/current to the physical directory without selecting staged versions" {
        $env:LOCALAPPDATA = $testRoot
        New-Item -ItemType Junction -Path $currentPath -Target $installRoot | Out-Null
        $stagedExe = Join-Path $testRoot "Codex\versions\99.0.0.0\ChatGPT.exe"
        New-Item -ItemType Directory -Path (Split-Path $stagedExe -Parent) -Force | Out-Null
        New-Item -ItemType File -Path $stagedExe -Force | Out-Null
        $candidates = @(Get-CodexWin32Candidates)
        Assert-True ($candidates -contains $exe)
        Assert-False ($candidates -contains (Join-Path $currentPath "ChatGPT.exe"))
        Assert-False ($candidates -contains $stagedExe)
    }
} finally {
    $env:LOCALAPPDATA = $originalLocalAppData
    $env:CODEX_CLI_PATH = $originalCli
    $env:CODEX_SPARKLE_ENABLED = $originalSparkle
    if (Test-Path -LiteralPath $currentPath) { [System.IO.Directory]::Delete($currentPath) }
    $resolvedRoot = [System.IO.Path]::GetFullPath($testRoot)
    $tempRoot = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath())
    if (-not $resolvedRoot.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Test cleanup path is outside the temporary directory"
    }
    Remove-Item -LiteralPath $resolvedRoot -Recurse -Force
}
Complete-TestRun
