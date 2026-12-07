Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = "node """ & scriptDir & "\launch.cjs"""
On Error Resume Next
shell.Run cmd, 0, False
If Err.Number <> 0 Then
    Err.Clear
    agExe = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\Antigravity\Antigravity.exe")
    If fso.FileExists(agExe) Then shell.Run """" & agExe & """", 1, False
End If
