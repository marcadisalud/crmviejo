$node = 'C:\Users\ReneDev\Downloads\crm-next-runtime\node-v26.13.0-win-x64\node.exe'
if (-not (Test-Path -LiteralPath $node)) {
    $node = (Get-Command node -ErrorAction Stop).Source
}

Set-Location -LiteralPath $PSScriptRoot
& $node 'node_modules/next/dist/bin/next' start --hostname 127.0.0.1 --port 3000
