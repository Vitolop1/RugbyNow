import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
test("real Python discovery, publisher and queue boundaries preserve all safety regressions",{timeout:60000},()=>{const result=spawnSync("python3",["-m","unittest","discover","-s","scripts/autopilot","-p","test_*.py"],{encoding:"utf8",timeout:55000});assert.equal(result.status,0,result.stdout+result.stderr);});
