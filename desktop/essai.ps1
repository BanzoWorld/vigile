# Essaie l'application installée sous Windows, sans rien modifier dedans : le script utilise la fenêtre
# comme une personne (écrire, cliquer) grâce à l'accessibilité de Windows, puis lit les rapports enregistrés.
# Usage : pwsh desktop/essai.ps1 <vigile.exe>
param([Parameter(Mandatory)][string]$Exe)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
$UIA = [Windows.Automation.AutomationElement]
$script:failed = 0
$script:window = $null

function Check($name, $ok, $detail = '') {
  if (-not $ok) { $script:failed++ }
  Write-Host "$(if ($ok) { 'ok   ' } else { 'ÉCHEC' }) $name $detail"
}
function Find($type, $pattern, $seconds = 30) {
  $condition = [Windows.Automation.PropertyCondition]::new($UIA::ControlTypeProperty, $type)
  $end = (Get-Date).AddSeconds($seconds)
  do {
    foreach ($e in $script:window.FindAll([Windows.Automation.TreeScope]::Descendants, $condition)) {
      if ($e.Current.Name -match $pattern) { return $e }
    }
    Start-Sleep -Milliseconds 400
  } while ((Get-Date) -lt $end)
  throw "introuvable dans la fenêtre : $pattern"
}
function Click($pattern, $seconds = 30) {
  (Find ([Windows.Automation.ControlType]::Button) $pattern $seconds).GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
}
function Photo($path) {
  $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds
  $image = [Drawing.Bitmap]::new($b.Width, $b.Height)
  [Drawing.Graphics]::FromImage($image).CopyFromScreen(0, 0, 0, 0, $image.Size)
  $image.Save($path, [Drawing.Imaging.ImageFormat]::Png)
}

$downloads = Join-Path $env:USERPROFILE 'Downloads'
$app = Start-Process $Exe -PassThru
try {
  $mine = [Windows.Automation.PropertyCondition]::new($UIA::ProcessIdProperty, $app.Id)
  for ($i = 0; $i -lt 60 -and -not $script:window; $i++) {
    Start-Sleep -Milliseconds 500
    $script:window = $UIA::RootElement.FindFirst([Windows.Automation.TreeScope]::Children, $mine)
  }
  Check 'ouverture de la fenêtre' ([bool]$script:window) $script:window.Current.Name

  foreach ($case in @(
      @{ target = 'npm:chalk'; report = 'vigile-chalk'; verdict = 'rien' },
      @{ target = 'pip install flask'; report = 'vigile-flask'; verdict = 'rien' },
      @{ target = 'github.com/BanzoWorld/unapp'; report = 'vigile-BanzoWorld_unapp'; verdict = 'rien' }
    )) {
    $field = Find ([Windows.Automation.ControlType]::Edit) '^(Link or install|Lien ou commande)'
    $field.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($case.target)
    Click '^(Scan|Analyser)$'
    Start-Sleep -Milliseconds 500
    Click '^JSON' 90
    $file = Join-Path $downloads "$($case.report).json"
    for ($i = 0; $i -lt 20 -and -not (Test-Path $file); $i++) { Start-Sleep -Milliseconds 250 }
    if (Test-Path $file) {
      $report = Get-Content $file -Raw | ConvertFrom-Json
      Check $case.target ($report.verdict -eq $case.verdict) "verdict : $($report.verdict), $($report.stats.files) fichiers"
    } else { Check $case.target $false 'pas de rapport' }
  }
  Check 'toujours ouverte à la fin' (-not $app.HasExited)
} catch {
  Check 'essai' $false $_.Exception.Message
} finally {
  Photo (Join-Path $PWD 'essai-bureau.png')
  if (-not $app.HasExited) { Stop-Process $app }
}
exit [int]($script:failed -gt 0)
