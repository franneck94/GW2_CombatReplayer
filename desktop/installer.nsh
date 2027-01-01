; Asks whether logs open with the app. A silent installation does not register them.
!macro customInstall
  MessageBox MB_YESNO "Open .zevtc logs with GW2 Combat Replayer?" /SD IDNO IDNO skipLogs
    WriteRegStr SHCTX "Software\Classes\.zevtc" "" "GW2CombatReplayer.log"
    WriteRegStr SHCTX "Software\Classes\GW2CombatReplayer.log\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
    WriteRegStr SHCTX "Software\Classes\GW2CombatReplayer.log\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  skipLogs:
!macroend

!macro customUnInstall
  DeleteRegKey SHCTX "Software\Classes\GW2CombatReplayer.log"
!macroend
