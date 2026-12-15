const assert = require('assert');
const { sectorAt } = require('./renderer/wheel');
assert.strictEqual(sectorAt(0, -100), 0);   // 위
assert.strictEqual(sectorAt(100, 0), 2);    // 오른쪽
assert.strictEqual(sectorAt(-100, 0), 5);   // 왼쪽
assert.strictEqual(sectorAt(5, 5), -1);     // 중심 = 취소
assert.strictEqual(sectorAt(0, -15), 0);    // 살짝만 끌어도(15px) 바로 인식
console.log('ok');
