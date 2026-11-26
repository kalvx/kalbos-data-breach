Set shell = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
folder = fs.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = folder
shell.Run "node.exe """ & folder & "\scripts\serve.mjs""", 0, False
WScript.Sleep 1200
shell.Run "http://127.0.0.1:47930"
