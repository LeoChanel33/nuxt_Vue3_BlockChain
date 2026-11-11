$ErrorActionPreference = 'Stop'
$backend = 'C:\Users\Leo\Desktop\sprinboot_Eth2.0_BlockChain'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$source = Join-Path $backend 'src\main\java\com\example\demo\chat'
New-Item -ItemType Directory -Path $source -Force | Out-Null
foreach ($name in @('ChatSocketConfig.java', 'ChatSocketHandler.java', 'ChatMemoryService.java')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination (Join-Path $source $name)
}
$pomPath = Join-Path $backend 'pom.xml'
$pom = [IO.File]::ReadAllText($pomPath)
if (!$pom.Contains('<artifactId>spring-boot-starter-websocket</artifactId>')) {
    $dependency = "`t`t<dependency>`n`t`t`t<groupId>org.springframework.boot</groupId>`n`t`t`t<artifactId>spring-boot-starter-websocket</artifactId>`n`t`t</dependency>`n"
    $position = $pom.LastIndexOf("`n", $pom.IndexOf('</dependencies>')) + 1
    $pom = $pom.Insert($position, $dependency)
    [IO.File]::WriteAllText($pomPath, $pom, $utf8)
}
$propertiesPath = Join-Path $backend 'src\main\resources\application.properties'
$properties = [IO.File]::ReadAllText($propertiesPath)
if (!$properties.Contains('chat.ollama-url=')) {
    $properties += @'


# Local wallet demo has no server-side login session. Enable auth after wiring a Principal.
chat.ollama-url=${CHAT_OLLAMA_URL:http://localhost:11434}
chat.model=${CHAT_MODEL:qwen2.5-coder:7b}
chat.allowed-origins=${CHAT_ALLOWED_ORIGINS:http://localhost:3000,http://127.0.0.1:3000}
chat.require-auth=${CHAT_REQUIRE_AUTH:false}
'@
    [IO.File]::WriteAllText($propertiesPath, $properties + "`n", $utf8)
}
$testPath = Join-Path $backend 'src\test\java\com\example\demo\chat'
New-Item -ItemType Directory -Path $testPath -Force | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'ChatSocketHandlerTest.java') -Destination (Join-Path $testPath 'ChatSocketHandlerTest.java')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'ChatMemoryServiceTest.java') -Destination (Join-Path $testPath 'ChatMemoryServiceTest.java')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'chat-memory-schema.sql') -Destination (Join-Path $backend 'database\chat-memory-schema.sql')
