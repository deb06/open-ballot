# Run the end-to-end smoke test against a dedicated disposable test database.
# Set OPEN_BALLOT_TEST_DB to a unique name beginning with open_ballot_test_.
# The existing open_ballot_test database is never reset implicitly.
#
#   $env:OPEN_BALLOT_TEST_DB = 'open_ballot_test_localrun1'
#   npm test

. "$PSScriptRoot\lib.ps1"

$testDbName = $env:OPEN_BALLOT_TEST_DB
if (-not $testDbName -or $testDbName -notmatch '^open_ballot_test_[a-z0-9_]{1,48}$') {
    Write-Host 'Set OPEN_BALLOT_TEST_DB to a new disposable database name beginning with open_ballot_test_. The persistent open_ballot_test database is not reset automatically.' -ForegroundColor Red
    exit 2
}

Assert-File $PhpExe 'Run scripts\setup.ps1 first.'

& "$PSScriptRoot\db-start.ps1"
if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
    exit 1
}

$testDbSql = "CREATE DATABASE IF NOT EXISTS $testDbName; GRANT ALL PRIVILEGES ON $testDbName.* TO '$DbUser'@'127.0.0.1'; GRANT ALL PRIVILEGES ON $testDbName.* TO '$DbUser'@'localhost';"
$testDbExit = Invoke-MariaRoot $testDbSql
if ($testDbExit -ne 0) {
    exit 1
}

$code = Invoke-Php @((Join-Path $Root 'test\smoke.php'))
$dropDbExit = Invoke-MariaRoot "DROP DATABASE IF EXISTS $testDbName;"
if ($dropDbExit -ne 0 -and $code -eq 0) {
    exit 1
}
exit $code
