param(
  [string]$repoName = "MyProperty",
  [string]$owner = "sou38826-stack",
  [string]$visibility = "public",
  [string]$remoteUrl = "https://github.com/sou38826-stack/MyProperty.git"
)

# If gh CLI is available, prefer it
if (Get-Command gh -ErrorAction SilentlyContinue) {
  if ($owner -ne "") { $full = "$owner/$repoName" } else { $full = $repoName }
  Write-Host "Creating repo with gh: $full ($visibility)"
  gh repo create $full --$visibility --source=. --remote=origin --push
  exit $LASTEXITCODE
}

if ($remoteUrl -ne "") {
  Write-Host "Adding remote origin $remoteUrl and pushing"
  git init
  git add .
  git commit -m "Initial commit"
  git branch -M main
  git remote add origin $remoteUrl
  git push -u origin main
  exit $LASTEXITCODE
}

Write-Host "Please install GitHub CLI (gh) or provide a remoteUrl parameter to push the repo. Example:`n./create_github_repo.ps1 -repoName MyProperty -owner myuser -visibility public`"; exit 1
