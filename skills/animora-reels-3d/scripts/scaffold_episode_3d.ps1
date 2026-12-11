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
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "out\preview_3d") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "src\three\scenes") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $TargetDir "src\data") | Out-Null

# Copy starter 3D template files (episode-specific scenes & data live in src/three/scenes and src/data)
Copy-Item -Path (Join-Path $TemplateDir "*") -Destination $TargetDir -Recurse -Force

# Reuse shared node_modules (includes three@0.186.1, @remotion/three, @react-three/fiber@8, remotion) via junction!
$TargetNodeModules = Join-Path $TargetDir "node_modules"
if (-not (Test-Path $TargetNodeModules) -and (Test-Path $SharedNodeModules)) {
    cmd /c mklink /J "`"$TargetNodeModules`"" "`"$SharedNodeModules`"" | Out-Null
    Write-Output "Linked shared 3D node_modules -> $SharedNodeModules"
}

Write-Output "Scaffolded Animora 3D episode workspace at: $TargetDir"
