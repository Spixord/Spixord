[CmdletBinding()]
param(
    # Generate first, then start the local documentation server.
    [switch]$Serve,

    # Generate first, then build the static documentation site.
    [switch]$Build,

    # Also fail when drf-spectacular emits warnings.
    [switch]$FailOnOpenApiWarnings,

    [string]$ComposeFile = "docker-compose.local.yaml",
    [string]$EditorService = "editor-backend",
    [string]$DocsHost = "localhost",
    [int]$DocsPort = 8800
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ($Serve -and $Build) {
    throw "Choose either -Serve or -Build, not both."
}

# Resolve repository root (this script is expected in /scripts).
$RepoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $RepoRoot

try {
    if (-not [System.IO.Path]::IsPathRooted($ComposeFile)) {
        $ComposeFile = Join-Path $RepoRoot $ComposeFile
    }

    $ComposeFile = [System.IO.Path]::GetFullPath($ComposeFile)

    if (-not (Test-Path -LiteralPath $ComposeFile -PathType Leaf)) {
        throw "Docker Compose file not found: $ComposeFile"
    }

    $GraphQLServices = @(
        "auth",
        "applications",
        "admin",
        "store"
    )

    $GraphQLDir = Join-Path $RepoRoot "docs/reference/graphql"
    $RestDir = Join-Path $RepoRoot "docs/reference/rest"

    New-Item -ItemType Directory -Force -Path $GraphQLDir, $RestDir |
        Out-Null

    $Utf8NoBom = [System.Text.UTF8Encoding]::new($false)

    function Write-TextFile {
        param(
            [Parameter(Mandatory)]
            [string]$Path,

            [Parameter(Mandatory)]
            [string]$Content
        )

        $Directory = Split-Path -Parent $Path

        New-Item -ItemType Directory -Force -Path $Directory |
            Out-Null

        [System.IO.File]::WriteAllText(
            $Path,
            $Content,
            $Utf8NoBom
        )
    }

    function Invoke-Compose {
        param(
            [Parameter(Mandatory)]
            [string[]]$ComposeArguments,

            [Parameter(Mandatory)]
            [string]$Description
        )

        $Arguments = @("-f", $ComposeFile) + $ComposeArguments

        & docker compose @Arguments

        if ($LASTEXITCODE -ne 0) {
            throw "$Description failed (exit code $LASTEXITCODE)."
        }
    }

    function New-RedocHtml {
        param(
            [Parameter(Mandatory)]
            [string]$Title,

            [Parameter(Mandatory)]
            [string]$SpecFile,

            [Parameter(Mandatory)]
            [string]$OutputPath
        )

        $SafeTitle = [System.Net.WebUtility]::HtmlEncode($Title)
        $SafeSpec = [System.Net.WebUtility]::HtmlEncode($SpecFile)

        $Html = @"
        <!doctype html>
        <html lang="en">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>$SafeTitle</title>
            <style>
                html, body {
                    margin: 0;
                    min-height: 100%;
                }
            </style>
        </head>
        <body>
            <redoc
                spec-url="$SafeSpec"
                disable-telemetry="true">
            </redoc>

            <script
                type="module"
                src="https://cdn.redoc.ly/redoc/v3.3.0/bundles/redoc.standalone.js">
            </script>
        </body>
        </html>
"@

        Write-TextFile -Path $OutputPath -Content $Html
    }

    # Export and validate GraphQL schemas

    Write-Host "`nExporting GraphQL schemas..." -ForegroundColor Cyan

    foreach ($Service in $GraphQLServices) {
        Write-Host "  Processing $Service..."

        $ContainerPath = "/tmp/spixord-$Service.graphql"
        $SchemaPath = Join-Path $GraphQLDir "$Service.graphql"

        # Validate the GraphQL schema and print its SDL.
        $PythonCode = "from $Service.schema import schema; open('$ContainerPath', 'w', encoding='utf-8').write(str(schema))"

        $Arguments = @(
            "exec",
            "-T",
            $Service,
            "uv",
            "run",
            "python",
            "manage.py",
            "shell",
            "-c",
            $PythonCode
        )

        Invoke-Compose `
            -ComposeArguments $Arguments `
            -Description "GraphQL schema generation for $Service"

        Invoke-Compose `
            -ComposeArguments @(
                "cp",
                "$($Service):$ContainerPath",
                $SchemaPath
            ) `
            -Description "GraphQL schema copy for $Service"

        if (-not (Test-Path -LiteralPath $SchemaPath -PathType Leaf)) {
            throw "GraphQL schema was not generated: $SchemaPath"
        }

        if ((Get-Item -LiteralPath $SchemaPath).Length -eq 0) {
            throw "GraphQL schema is empty: $SchemaPath"
        }

        Write-Host "  Exported $Service successfully." -ForegroundColor Green
    }

    # 2. Generate GraphQL ReDoc pages

    Write-Host "`nGenerating GraphQL documentation..." -ForegroundColor Cyan

    foreach ($Service in $GraphQLServices) {
        $Title = "$($Service.Substring(0, 1).ToUpperInvariant())$($Service.Substring(1)) GraphQL API"

        $HtmlPath = Join-Path $GraphQLDir "${Service}-redoc.html"
        $MarkdownPath = Join-Path $GraphQLDir "$Service.md"

        New-RedocHtml `
            -Title $Title `
            -SpecFile "$Service.graphql" `
            -OutputPath $HtmlPath

        # Zensical defaults to directory-style URLs.
        $IframePath = "${Service}-redoc.html"

        $SchemaLink = "$Service.graphql"

        $Markdown = @"
---
hide:
  - toc
---

# $Title

<iframe
    src="$IframePath"
    title="$Title"
    style="width:100%; height:85vh; min-height:700px; border:0; background:#fff">
</iframe>

[Download GraphQL SDL]($SchemaLink)
"@

        Write-TextFile -Path $MarkdownPath -Content $Markdown

        Write-Host "  Created $Service GraphQL reference." -ForegroundColor Green
    }

    # 3. Export and validate Editor REST OpenAPI schema

    Write-Host "`nExporting Editor REST schema..." -ForegroundColor Cyan

    $RestContainerPath = "/tmp/spixord-editor-openapi.yaml"
    $RestSchemaPath = Join-Path $RestDir "editor.yaml"

    $RestArguments = @(
        "exec",
        "-T",
        $EditorService,
        "uv",
        "run",
        "python",
        "manage.py",
        "spectacular",
        "--file",
        $RestContainerPath,
        "--validate"
    )

    if ($FailOnOpenApiWarnings) {
        $RestArguments += "--fail-on-warn"
    }

    Invoke-Compose `
        -ComposeArguments $RestArguments `
        -Description "Editor OpenAPI schema generation"

    Invoke-Compose `
        -ComposeArguments @(
            "cp",
            "$($EditorService):$RestContainerPath",
            $RestSchemaPath
        ) `
        -Description "Editor OpenAPI schema copy"

    if (-not (Test-Path -LiteralPath $RestSchemaPath -PathType Leaf)) {
        throw "REST schema was not generated: $RestSchemaPath"
    }

    if ((Get-Item -LiteralPath $RestSchemaPath).Length -eq 0) {
        throw "REST schema is empty: $RestSchemaPath"
    }

    Write-Host "  Exported Editor REST schema successfully." -ForegroundColor Green

    # 4. Generate Editor REST ReDoc page

    Write-Host "`nGenerating Editor REST documentation..." -ForegroundColor Cyan

    $RestHtmlPath = Join-Path $RestDir "redoc.html"
    $RestMarkdownPath = Join-Path $RestDir "editor.md"

    New-RedocHtml `
        -Title "Spixord Editor REST API" `
        -SpecFile "editor.yaml" `
        -OutputPath $RestHtmlPath

    $RestIframePath = "redoc.html"

    $RestMarkdown = @'
---
hide:
  - toc
---

# Editor REST API

<iframe
    src="REPLACE_IFRAME_PATH"
    title="Editor REST API"
    style="width:100%; height:85vh; min-height:700px; border:0; background:#fff">
</iframe>

'@ -replace "REPLACE_IFRAME_PATH", $RestIframePath

    Write-TextFile -Path $RestMarkdownPath -Content $RestMarkdown

    Write-Host "  Created Editor REST reference." -ForegroundColor Green

    # 5. Serve or build documentation

    Write-Host "`nDocumentation generation completed." -ForegroundColor Green

    if ($Serve) {
        Write-Host "Starting Zensical at http://${DocsHost}:$DocsPort ..." `
            -ForegroundColor Cyan

        & uv run --project backend --group docs zensical serve `
            -a "${DocsHost}:$DocsPort"

        if ($LASTEXITCODE -ne 0) {
            throw "Zensical serve failed."
        }
    }
    elseif ($Build) {
        Write-Host "Building static documentation site..." -ForegroundColor Cyan

        & uv run --project backend --group docs zensical build

        if ($LASTEXITCODE -ne 0) {
            throw "Zensical build failed."
        }

        Write-Host "Documentation build completed." -ForegroundColor Green
    }
    else {
        Write-Host "Generated API schemas and documentation pages." `
            -ForegroundColor Green
    }
}
finally {
    Pop-Location
}
