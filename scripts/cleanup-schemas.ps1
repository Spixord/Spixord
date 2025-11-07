$folders = @('auth','applications','admin','upload','editor')

foreach ($f in $folders) {
    $file = Join-Path -Path "backend\$f" -ChildPath "schema.graphql"
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "$f schema.graphql deleted"
    } else {
        Write-Host "$f schema.graphql not found"
    }
}
