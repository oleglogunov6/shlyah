#!/bin/bash
# малює всі кадри в fin/ (на двох ядрах близько 20 хвилин), потім збирає їх у програму
set -e
cd "$(dirname "$0")"; mkdir -p fin; P=${PY:-python3}
for v in day night; do
  $P scene.py --v $v --m phone --k 3 --s 72 --dof .6 --o fin/phone-$v.png
  $P scene.py --v $v --m car   --k 3 --s 48 --n 30   --o fin/car-$v
  $P scene.py --v $v --m wave  --k 3 --s 72 --dof .6 --o fin/wave-$v
  $P scene.py --v $v --m wide  --k 2 --s 56 --dof .6 --o fin/wide-$v.png
done
$P pack.py; $P css.py
