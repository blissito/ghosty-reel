#!/bin/bash
# hoja de cuadros: sheet.sh video salida columnas t1 t2 …
v=$1;o=$2;c=$3;shift 3;e="";for t in "$@";do e+="eq(n\,$(python3 -c "print(round($t*30))"))+";done
ffmpeg -v error -y -i $v -vf "select='${e}0',scale=360:-1:flags=area,tile=${c}x$(( ($#+c-1)/c ))" -fps_mode vfr -frames:v 1 $o
