& {
    $ErrorActionPreference = "Stop"
    Set-Location (Join-Path $HOME "RetailAnalytics")
    $root = $env:HADOOP_HOME
    if (-not $root) { $root = "C:\hadoop" }
    $hadoop = Join-Path $root "bin\hadoop.cmd"
    $hdfs = Join-Path $root "bin\hdfs.cmd"
    $fs = (& $hdfs getconf -confKey fs.defaultFS |
        Select-Object -Last 1).Trim()
    if ($LASTEXITCODE -ne 0 -or $fs -notlike "hdfs://*") {
        throw "Check fs.defaultFS in core-site.xml."
    }
 
    $lib = Join-Path $root "share\hadoop\tools\lib"
    $jar = Get-ChildItem $lib -Filter "hadoop-streaming-*.jar" |
        Select-Object -First 1
    if (-not $jar) { throw "Streaming JAR not found." }
 
    foreach ($file in @("mapper.py", "reducer.py")) {
        if (-not (Test-Path $file)) { throw "Missing $file" }
    }
    python --version
    if ($LASTEXITCODE -ne 0) { throw "Python unavailable." }
    $inputList = & $hdfs dfs -ls "/retail/input/retail_sales.csv"
    if (-not (($inputList | Out-String).Contains("/retail/input/retail_sales.csv"))) { throw "HDFS input missing." }

 
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss-fff"
    $output = "/retail/mr-stage/output-$stamp"
    $jobArgs = @(
        "jar", $jar.FullName,
        "-D", "mapreduce.framework.name=local",
        "-D", "fs.defaultFS=$fs",
        "-D", "hadoop.tmp.dir=C:/hadoop/MRTemp",
        "-D", "mapreduce.job.reduces=1",
        "-file", "mapper.py", "-file", "reducer.py",
        "-input", "/retail/input/retail_sales.csv",
        "-output", $output,
        "-mapper", "python mapper.py",
        "-reducer", "python reducer.py"
    )
    New-Item -ItemType Directory -Force C:\hadoop\RetailStage | Out-Null
    Copy-Item mapper.py,reducer.py C:\hadoop\RetailStage -Force
    Push-Location C:\hadoop\RetailStage
    $oldUser = $env:HADOOP_USER_NAME
    $env:HADOOP_USER_NAME = "retailjob"
    try {
        & $hadoop @jobArgs
    } finally {
        Pop-Location
        $env:HADOOP_USER_NAME = $oldUser
    }

    if ($LASTEXITCODE -ne 0) {
        throw "MapReduce failed. Inspect the job output."
    }
    $listing = & $hdfs dfs -ls $output
    Write-Host ($listing | Out-String)
    if (-not (($listing | Out-String).Contains("$output/_SUCCESS"))) { throw "Missing _SUCCESS." }

 
    $tempResult = "results-$stamp.tmp"
    & $hdfs dfs -get "$output/part-00000" $tempResult
    if (-not (Test-Path $tempResult) -or (Get-Item $tempResult).Length -eq 0) { throw "Unable to retrieve results." }
    Move-Item -Force $tempResult "results.txt"

    Write-Host "MapReduce completed: $output"
    Write-Host "Local result: results.txt"
}