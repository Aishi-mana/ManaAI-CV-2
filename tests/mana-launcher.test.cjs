const {test}=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),path=require('node:path');
test('launcher releases only verified orphaned binaries and preserves live or unrelated Mana instances',()=>{
 const script=path.resolve('scripts/prepare-mana-launch.ps1').replace(/'/g,"''"),expected=path.resolve('src-tauri/target/debug/mana.exe');
 for(const kind of ['orphan','visible','parent','unrelated','none']){
  const code=`$testKind='${kind}';$testPath='${expected}';
function Get-CimInstance {
 param($ClassName,$Filter)
 if($Filter -like "Name=*"){
  if($testKind -ne 'none'){[pscustomobject]@{ProcessId=123;ParentProcessId=456;ExecutablePath=$(if($testKind -eq 'unrelated'){'C:\\Other\\mana.exe'}else{$testPath})}}
 }elseif($testKind -eq 'parent'){[pscustomobject]@{ProcessId=456}}
}
function Get-Process {[CmdletBinding()]param($Id) $p=[pscustomobject]@{Path=$testPath;MainWindowHandle=$(if($testKind -eq 'visible'){12}else{0})};$p|Add-Member -MemberType ScriptMethod -Name WaitForExit -Value {param($milliseconds) return $true};return $p}
function Stop-Process {[CmdletBinding()]param($InputObject,[switch]$Force) Write-Output 'TEST_STOPPED'}
& '${script}' -ExecutablePath $testPath`;
  const result=spawnSync('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-Command',code],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,['visible','parent'].includes(kind)?1:0,kind+': '+result.stdout+result.stderr);
  assert.equal(result.stdout.includes('TEST_STOPPED'),kind==='orphan',kind);
 }
});
