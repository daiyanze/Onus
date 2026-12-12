# Proves: README.zh-CN.md is gone and no tracked file links to it; README.md lost only that line.
set -e
test ! -e README.zh-CN.md || { echo "README.zh-CN.md exists"; exit 1; }
if git grep -n 'zh-CN' -- . ':!acceptance' ; then echo "a link to zh-CN is left"; exit 1; fi
n=$(git diff --numstat 2dcf83b -- README.md | awk '{print $1+$2}')
test "${n:-0}" -le 1 || { echo "README.md changed in $n lines"; exit 1; }
echo "README.zh-CN.md is gone, and only its link line left README.md."
