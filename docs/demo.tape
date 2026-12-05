# Record the README demo GIF with vhs (https://github.com/charmbracelet/vhs):
#   vhs docs/demo.tape
Output docs/demo.gif
Set FontSize 16
Set Width 1300
Set Height 760
Set Theme "Catppuccin Mocha"
Set TypingSpeed 40ms

Type "npx spec-bridge demo"
Enter
Sleep 4s
Type "npx spec-bridge convert examples/prd-team-invites.md --target both --out /tmp/sb"
Enter
Sleep 3s
Type "sed -i 's/after 7 days/after 14 days/' examples/prd-team-invites.md && npx spec-bridge sync --dir /tmp/sb"
Enter
Sleep 5s
