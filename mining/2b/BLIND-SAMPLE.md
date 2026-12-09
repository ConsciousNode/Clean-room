# Blind sample for a second rater (40 defect rows, seed 20261208)

For each row, write `id|CLASS[;CLASS]|whose` — primary class first. Vocabulary and meanings are in the
docstring of `tools/merge_2b.py`. whose = builder / spec / auditor / shared. Don't look at LESSONS-2b.csv first.

**8** · Bare-USB 10  
Five undriven nets (audit-probes/undriven.txt). These are nets some chip reads but no chip drives. Round 9  
_had none, so all five arrived this round: - SE0_PREV_N (U150): Neon's find. It silently turns off receive CRC-16 checking, which is why Test 7's flipped CRC never retried and why the bad sector at FS_MAX_HOST−0.25 was accepted. - RX_STUFF_ERR (U60, the ACK gate): a stuffing error may never block an _

**15** · Bare-USB 4  
Test 9 (determinism) is shown as FAIL although the two traces match (12fff434… both times). The gate requires  
_the workload to pass too. Defensible, but the row should say "deterministic; workload fails" so it doesn't read as a determinism bug._

**18** · Bare-USB 5  
Reception depends on phase, not just margin. FS device skew (host 0%, min corner, enumeration + one sector):  
_| skew | result | | --- | --- | | −3% … +0.25% | pass | | +0.4% | fail | | +0.5 / +0.6 / +0.75% | pass | | +0.9 / +1 / +2 / +3% | fail | | −4% / −5% | fail | - It isn't monotonic, and +0.4% relative skew is inside USB's own envelope (±0.25% host plus ±0.25% device). - So the ±0.25/∓0.25 corners pass_

**27** · Bare-USB 3  
The framing bug isn't fixed. Full speed still fails at GET_DEVICE_DESC, and low speed now gets further  
_(GET_CONFIG_DESC). The low-speed max corner shows 6,250 setup/hold violations._

**35** · Bare-USB 6  
Static timing: the design can't run at 48 MHz on real parts. audit-probes/sta.js walks the netlist's  
_combinational arcs, gate slice by gate slice. It times each register-to-register path launched and captured by CLK_48M, at period 20.78 ns (+0.25%). Strict mode keeps synchronous arcs only, with no async clears and no transceiver echo: | corner | endpoints with negative slack | worst slack | | --- |_

**37** · Bare-USB 6  
Mutants (Test 6) were judged at max, where the baseline fails, so nothing could be killed. I reran all 10 at  
_min, with the LS keyboard (enumerate + 100 keystrokes, probe6.js): - baseline: 100/100; - killed (7): crc16_tap_moved, bit_stuff_off_by_one, nrzi_rx_inverted, turnaround_short, fsm_bad_next_state, auto_ack_late, reg_dec_swapped; - survived (3), each because this workload can't see it: - sof_missing:_

**47** · Bare-USB 7  
Timing is the whole remaining problem. Both STAs agree: at max, 115 of 137 endpoints fail, by up to 67.7 ns.  
_Nothing in the netlist moved toward closing it. Round 8 should be about this and nothing else._

**58** · Stella-Maxima   
Finding 1: sapience on a timer (fixed)  
_The civilization-founding rule in _stepBiosphere was: js child.intelligence >= 0.42 || (bio.phyloTree.length >= 6 && t >= 2.6) followed by child.intelligence = Math.max(0.55, child.intelligence). That second line raised the founder's recorded intelligence after the fact, so a clock-founded civilizat_

**68** · bEATsts 1  
4. Content is thin against the spec  
_| | Measured | |---|---| | NPCs | 35 | | NPC dialogue strings | 18 | | Side quests | 2 (q1_butter, q2_lid), plus the truffle pickup | | Soundtrack | 14 tracks, 42.7 s total (loops of 1.4–4.2 s) | | Moves | 51; every species learns exactly 4 | | Items | 11 | Every Pantry Mart sells the same 11 items,_

**77** · bEATsts 2.1  
Fake quest bot (honesty). Test 10 writes quests[...] = true and calls the reward function directly. No quest is shown completable through input.  
__

**92** · bEATsts 2  
One key tap moves two tiles (20/20 taps of 30 ms, 17/20 instant taps).  
_- Cause: keydown calls pressButton and moves immediately but doesn't set moveCooldown. On the next frame, update() sees the key held with cooldown 0 and moves again. - Fix: set moveCooldown = 0.14 when pressButton moves in the overworld. - In battle, the player's HP box covers the bottom of the wild_

**98** · bEATsts gba-argon-3  
What the zeroed timers hide. Two reference effects are missing from the ROM:  
_- the 0.22 s fade on every map change (img/missing_map_fade.png); - the 0.35 s move flash over the foe in battle (img/missing_move_flash.png). The ROM has no flash code at all._

**111** · bEATsts gba-1  
3. Tests 3, 6 and 7 write ROM private memory (rule violation)  
_- GBA-RULES.md: "reading or writing ROM state through anything but the mailbox and setKeys" is forbidden. - What the tests poke: - Test 3 sets up all 2,000 battles by poking EWRAM (0x02001000 seed, 0x02001100… battle state) and reads party HP from private RAM; - Test 6 pokes map, screen and foe; - T_

**112** · bEATsts gba-1  
Small  
_- The REPORT summary's SHA/CRC (19cc…, 0x88BF4C5C) and code size (21,876) are stale. The shipped ROM is 193e… / 0xB177285D, with 21,884 bytes of code. - Test 1's memory budgets are typed constants, not measured. - The full-box cap (151 + 6) is disclosed and reasonable._

**118** · bEATsts gba-3  
Coverage gap: the shipped replays never exercise a multi-page dialog. Paging is verified here by vera.js, but the suite itself should include an NPC with a lon…  
__

**142** · LEARNS 0.0016  
2c. Tier 3 was a MUST, and was only about a third done (undisclosed)  
_The spec made Tier 3 a MUST if Tier 2 showed any LEARNS advantage, and Tier 2 shows LEARNS beating the Transformer. The delivery ran: - helix=off, 5 seeds; - helixRotation=none, 5 seeds; - helixRetention=fixed, 1 seed. helixRetention=none, frontierPresent=off and recordB=off were never run, and the _

**145** · LEARNS 0.0016  
helix=off reported as a LOSS, CI [+0.0079, +0.3865]. tables.js's own paired statistics give [−0.0455, +0.4399], inconclusive. Seed 3 is an outlier (1.45 vs abo…  
__

**154** · Quod   
A false comment in the library: it promises a Quod deadCellsBitmask that doesn't exist.  
__

**165** · SpiralOS   
Cosmetic: the top bar says i586 on Triton. The unmodified OS only checks machine_id == 1 and otherwise draws i586, as Argon documented. Fixing it means changin…  
__

**167** · SpiralOS   
Snake needs a key press per step. This is not an interrupt bug (my earlier guess was wrong). snake_step() is only called from the key and click handlers, and t…  
__

**171** · The-Autoencofabulator research:1  
1. Sherlock likelihood: the count memory does the work, not the transformer  
_| (test split, linear schedule, phone, seed 101) | bytes scored | full model | transformer only | count memory only | |---|---:|---:|---:|---:| | as reported (20 steps) | 384 | 3.1886 | 4.8415 | 2.8534 | | 20 steps | 19,200 | 3.4557 | 4.8735 | 3.1033 | | 600 steps | 19,200 | 3.7167 | 4.5448 | 3.1033_

**173** · The-Autoencofabulator research:1  
3. BMP properties  
_| | shape count (±1) | colour | output bytes identical to a training image | |---|---:|---:|---:| | as delivered (training-patch anchors on) | 100% | 100% | 100% | | model only | 75% | 100% | 4.8% | As delivered, the outputs *were* training images. The model-only numbers are real, but the bars are l_

**184** · SpiralOS kehai-1.8  
Weaker than the spec in several places.  
_- Zork's stream 2 transcript is checked only for the words "West of House", not byte for byte against the Z-machine oracle (§6.1). It runs only on TabComp, not all three machines. - Triton's clipboard is tested from the host side only: setHostClipboard then getHostClipboard. The guest never reads or_

**193** · SpiralOS kehai-1.7  
Test 4 can't pass: on the feature-test stories, the interpreter never reaches input. For each of test_v4.z4, test_v5.z5 and test_v8.z8, the guest prints the st…  
__

**195** · SpiralOS kehai-1.7  
The tray's Eject Files always produces empty files. In extractTrayFatFiles → walkDir, the start cluster and size are read as dv.getUint16(off + 20), dv.getUint…  
__

**200** · SpiralOS kehai-1.6  
Test 7: text areas get "a b" + Enter with no dialog. FAIL. (run-test7.log)  
_- Typed keys don't reach the Shell: focus is on window 3 at boot. - With that check skipped, the Notes buffer holds its preloaded text instead of "a b". - The Space-in-Notes fix therefore isn't demonstrated. It needs Kham's Toshiba retest, or a corrected test._

**201** · SpiralOS kehai-1.6  
Test 8: x86 shutdown. FAIL. (run-test8.log) The CPU does halt after shutdown, but the file written  
_beforehand (/home/survive.txt) isn't on the disk after reboot. Either the write or the shutdown flush is broken, and the soft-reboot fix can't be called verified until it does._

**204** · Hummingbird   
AAA / AAS used 8086 semantics. They adjusted AL and AH separately (AL+6, AH+1). The 80286 and later,  
_Pentium included, add or subtract 0x106 on the whole of AX, so a carry out of AL ripples into AH. This only shows when AL ≥ 0xFA, so it took the hardware oracle to catch it._

**208** · Hummingbird   
The PIT ignores what the OS programs it to. IRQ0 fires on a fixed schedule by CPU mode: every 1,000  
_steps in real mode and every 1,000,000 in protected mode, with a halted step counting 250 or 10,000 steps. That reproduces KolibriOS's 100 Hz exactly (the RTC already assumes a 100 MIPS virtual clock). An OS that programs a different rate (DOS's 18.2 Hz, Linux's HZ, GRUB's timeout) gets the wrong ti_

**211** · Hummingbird   
The scripted app demo is timing- and layout-specific. On the studio floppy, SHELL doesn't open, because  
_that floppy has no SHELL (see kolibrios/README.md). Its other clicks land._

**216** · Hummingbird   
Determinism numbers: REPORT's cycle counts and hashes (e.g. 300,326,845 at 50 M) don't match this build's (544,060,638 at 50 M, before the fix). The property h…  
__

**223** · Speedster 2  
One continuous brush stroke commits as several pieces (§1.4). Spec: "the committed fill is one connected region for one continuous stroke."  
_- In the browser: a plain V drawn with the mouse in ~13 px steps comes out in two pieces, split at the corner (shots/r1-vs-r2-dashes.png). Round 1 drew the same V whole. The walkthrough's first stroke came out visibly dashed (shots/wt-4-onion.png). - Root cause is in the core, not the pointer path. _

**231** · Trytris gba  
One bot-plan mismatch: game 7, lock 46, piece P3. The ROM had an empty plan; makePlan gave ROT_CW, RIGHT, RIGHT. Cause not yet found (it could be my sampling m…  
__

**273** · Triton desktop  
Assertions read private guest memory instead of the framebuffer (severity: low). The spec asked for checks through files written and framebuffer readback. Only…  
__

**279** · Triton triton5:1  
Cosmetic: the page's status bar still says "Triton 4.0 Balanced-Ternary Workstation".  
__

**285** · Triton triton5:4  
Test 4's method differs from the spec, and the report doesn't say so.  
_- The spec asks for the same NetBSD sources built natively on the host (with tools/compat), plus ls -l on a tree with fixed times and sizes. - The delivered test compares against the host's GNU tools and has no ls -l. pwd is compared to a hard-coded /. - The 22 matches are real, but they're matches _

**289** · Triton triton5:4  
Minor, needs a sentence in the report: the host loads t5kern.elf into guest RAM before boot  
_(run-netbsd.js, loadKernel). That's a boot loader, and fine, but the "host touches only DMA" rule needs that exception written down._

**291** · Triton triton5:4.2  
The sysroot was missing 11 header entries (including machine/). I filled them in from round 4.1's sysroot to  
_run the compiler regressions. That's worth fixing in the next bundle._

**294** · Triton triton5:3.1  
The differential generator is still template-based. Each program is one fixed skeleton plus 3 statements picked from 8 hand-written snippets. The coverage coun…  
__

**325** · Triton desktop/apps/carpet  
ADD's corners leave the pixel range (minor, cosmetic).  
_- x + y runs from −135 to +133, and MULI R5, R5, #3 makes that −405..+399. - A pixel's colour is its low 6 trits (±364). ISA-3.md §2 says a pixel tryte's high 3 trits are 0. - In the two corners where |x + y| > 121, which is 183 pixels, CARPET stores trytes with a non-zero high trit. The framebuffer_

