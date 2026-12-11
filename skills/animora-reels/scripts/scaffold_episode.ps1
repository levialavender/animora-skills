param(
    [Parameter(Mandatory=$true)]
    [string]$TargetDir,
    [string]$SharedNodeModules = "d:\code\animora\node_modules"
)

$ErrorActionPreference = "Stop"
$SkillRoot = Split-Path -Parent $PSScriptRoot
$TemplateDir = Join-Path $SkillRoot "assets\template"

if (-not (Test-Path $TemplateDir)) {
    throw "Template directory not found at $TemplateDir"
}

New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "public\audio") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "out\preview") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "src\scenes") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "src\data") | Out-Null

# Copy starter template files (episode-specific scenes/data live in src/scenes & src/data and are preserved)
Copy-Item -Path (Join-Path $TemplateDir "*") -Destination $TargetDir -Recurse -Force

# Reuse shared node_modules via directory junction to skip npm install!
$TargetNodeModules = Join-Path $TargetDir "node_modules"
if (-not (Test-Path $TargetNodeModules) -and (Test-Path $SharedNodeModules)) {
    cmd /c mklink /J "`"$TargetNodeModules`"" "`"$SharedNodeModules`"" | Out-Null
    Write-Output "Linked shared node_modules -> $SharedNodeModules"
}

Write-Output "Scaffolded Animora episode workspace at: $TargetDir"
