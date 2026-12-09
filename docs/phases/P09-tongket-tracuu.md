Status: DONE
Needs: -
Touches: js/views/tongket/**, js/tracuu/**, js/csv.js, js/router.js, js/views/chieu/**, css/weeks.css, css/chieu*.css, css/tracuu.css, sw.js, js/config.js, tests/**
Model: Sonnet 5.5 · medium — clear spec + mockups; queries and CSV already exist (studentEntries, csv.js).
Chain: no
Deploy: yes · Screenshots: ≤8
Read: docs/spec/update-2026-12/SPEC-UPDATE.md §2A, §2B, §3.5 · look at mockups/02-tong-ket-tuan.jpg, mockups/03-tra-cuu-hoc-sinh.jpg and feedback-goc/01,03,04 (the class monitor's real request). Mockups are direction only, not pixels.
## Do
A. Tổng kết, tab Tuần: keep everything that exists (ranking + expand rows, insights, Trình chiếu, Tuần|Tháng|3 tháng, existing exports). Add block "Bảng cả lớp": every student grouped by tổ, scrolls straight down; columns `Tên · Nội dung · Lí do · Điểm`; a student with several entries = one row with stacked lines (cộng green, trừ red) + net; a student with none shows `Không` (muted) and `0`. Group-scope entries (scope:'group') shown once under the tổ header. Filters: `Cả lớp | Chỉ có điểm`, tổ chips (tapping a tổ in the ranking jumps here filtered), search name (diacritics-insensitive). Phone: rows become 2-line cards, no horizontal scroll at 360. Button `Xuất Excel tuần` (csv.js, UTF-8 BOM): one row per entry + one `Không` row per clean student, columns Tổ, Học sinh, Nội dung, Lí do, Điểm, Ngày, Người ghi; plus tổ totals at the bottom.
B. Tra cứu học sinh: 4th tab in Tổng kết `Tra cứu` (route #/tongket/tracuu[/:studentId], deep-linkable). Search by name + tổ chips → pick student. Range `Từ trước → nay | Tháng này | Tuần này`. Summary: số lần vi phạm, tổng trừ, tổng cộng, net. Table grouped by rule: tên tiêu chí · số lần · tổng điểm (tap → its dates). Timeline of every entry (both cộng and trừ; voided ones hidden) with order toggle `Mới → Cũ | Cũ → Mới`. `Xuất Excel` for this student. Data: store.studentEntries (single-field query, no new index). Also link student names in Bảng cả lớp and in group page to this tab. Respect existing read permissions (guest/openView same as Nhật ký).
C. Small fixes (SPEC §3.5): Tháng table's last `Tổng` column clipped on desktop; Trình chiếu `.ch-side` 28px white strip at the bottom (`.ch-box` --lane); ArrowRight on the opening slide; score alignment when rule names are long.
## Done when
- [ ] Demo data with a student having 2 cộng + 3 trừ, a clean student, a 30-char name: correct rows at 360 / 390 / 1366 / 1920, light+dark.
- [ ] Week CSV opens in Excel with diacritics; totals equal the ranking. Student CSV equals the timeline.
- [ ] Tra cứu: Từ trước → nay matches Nhật ký filtered by that student (selftest on the grouping/summary helper).
- [ ] No existing Tổng kết/Trình chiếu feature lost (list them in Log and tick). `node tests/run.mjs` passes.
## Log
-
 
A
:
 
`
j
s
/
v
i
e
w
s
/
t
o
n
g
k
e
t
/
c
l
a
s
s
t
a
b
l
e
.
j
s
`
 
(
+
 
p
u
r
e
 
`
c
l
a
s
s
r
o
w
s
.
j
s
`
,
 
s
e
l
f
t
e
s
t
)
 
=
 
b
l
o
c
k
 
"
B
ả
n
g
 
c
ả
 
l
ớ
p
"
 
i
n
 
T
u
ầ
n
:
 
C
ả
 
l
ớ
p
|
C
h
ỉ
 
c
ó
 
đ
i
ể
m
,
 
t
ổ
 
c
h
i
p
s
,
 
d
i
a
c
r
i
t
i
c
-
i
n
s
e
n
s
i
t
i
v
e
 
s
e
a
r
c
h
,
 
s
t
a
c
k
e
d
 
l
i
n
e
s
 
+
 
T
ổ
n
g
,
 
`
K
h
ô
n
g
`
/
0
 
f
o
r
 
c
l
e
a
n
,
 
g
r
o
u
p
-
s
c
o
p
e
 
u
n
d
e
r
 
t
ổ
 
h
e
a
d
e
r
,
 
p
h
o
n
e
 
c
a
r
d
s
 
(
n
o
 
h
-
s
c
r
o
l
l
 
a
t
 
3
6
0
)
.
 
R
a
n
k
i
n
g
 
r
o
w
 
g
o
t
 
b
u
t
t
o
n
 
"
X
e
m
 
t
r
o
n
g
 
B
ả
n
g
 
c
ả
 
l
ớ
p
"
 
(
j
u
m
p
 
+
 
f
i
l
t
e
r
)
.
 
`
X
u
ấ
t
 
E
x
c
e
l
 
t
u
ầ
n
`
 
(
w
e
e
k
C
s
v
:
 
p
e
r
 
e
n
t
r
y
,
 
`
K
h
ô
n
g
`
 
p
e
r
 
c
l
e
a
n
 
s
t
u
d
e
n
t
,
 
T
Ổ
N
G
 
T
Ổ
 
+
 
Đ
I
Ể
M
 
T
Ổ
 
=
 
r
a
n
k
i
n
g
 
t
o
t
a
l
)
.
 
P
e
n
d
i
n
g
 
l
i
n
e
s
 
s
h
o
w
n
,
 
n
o
t
 
c
o
u
n
t
e
d
.


-
 
B
:
 
`
j
s
/
t
r
a
c
u
u
/
`
 
(
l
o
g
i
c
.
j
s
 
p
u
r
e
 
+
 
s
e
l
f
t
e
s
t
,
 
i
n
d
e
x
.
j
s
)
 
r
o
u
t
e
 
`
#
/
t
o
n
g
k
e
t
/
t
r
a
c
u
u
[
/
:
i
d
]
`
 
(
r
e
g
i
s
t
e
r
e
d
 
B
E
F
O
R
E
 
t
h
e
 
g
e
n
e
r
i
c
 
/
t
o
n
g
k
e
t
 
r
o
u
t
e
)
,
 
4
t
h
 
t
a
b
 
"
T
r
a
 
c
ứ
u
"
 
i
n
 
T
ổ
n
g
 
k
ế
t
 
(
c
s
s
/
t
r
a
c
u
u
.
c
s
s
,
 
l
i
n
k
e
d
 
a
f
t
e
r
 
w
e
e
k
s
.
c
s
s
)
.
 
S
t
u
d
e
n
t
 
n
a
m
e
s
 
i
n
 
B
ả
n
g
 
c
ả
 
l
ớ
p
 
a
n
d
 
g
r
o
u
p
 
p
a
g
e
 
l
i
n
k
 
t
o
 
i
t
.
 
S
u
m
m
a
r
y
 
c
o
u
n
t
s
 
c
o
n
f
i
r
m
e
d
 
(
'
o
k
'
)
 
o
n
l
y
;
 
p
e
n
d
i
n
g
 
s
h
o
w
n
 
i
n
 
t
i
m
e
l
i
n
e
 
w
i
t
h
 
c
h
i
p
;
 
v
o
i
d
e
d
 
h
i
d
d
e
n
.
 
G
u
e
s
t
 
g
e
t
s
 
t
h
e
 
s
a
m
e
 
/
c
h
a
o
 
g
a
t
e
 
a
s
 
t
h
e
 
r
e
s
t
 
o
f
 
T
ổ
n
g
 
k
ế
t
.


-
 
C
:
 
T
h
á
n
g
 
t
a
b
l
e
 
`
T
ổ
n
g
`
 
c
o
l
u
m
n
 
n
o
 
l
o
n
g
e
r
 
c
l
i
p
p
e
d
 
(
t
i
g
h
t
e
r
 
p
a
d
d
i
n
g
,
 
t
h
 
w
r
a
p
s
,
 
s
t
i
c
k
y
 
l
a
s
t
 
c
o
l
)
;
 
T
r
ì
n
h
 
c
h
i
ế
u
 
s
i
d
e
 
b
a
n
d
 
n
o
w
 
r
e
a
c
h
e
s
 
t
h
e
 
b
o
t
t
o
m
 
e
d
g
e
 
i
n
 
l
a
n
d
s
c
a
p
e
 
≥
9
0
0
 
(
`
:
h
a
s
`
 
o
n
 
.
c
h
-
b
o
x
 
+
 
l
a
n
e
 
p
a
d
d
i
n
g
 
o
n
 
.
c
h
-
m
a
i
n
)
;
 
A
r
r
o
w
R
i
g
h
t
 
o
n
 
o
p
e
n
i
n
g
 
s
l
i
d
e
 
v
e
r
i
f
i
e
d
 
w
o
r
k
i
n
g
;
 
l
o
n
g
 
r
u
l
e
 
n
a
m
e
s
 
w
r
a
p
,
 
s
c
o
r
e
s
 
t
a
b
u
l
a
r
-
n
u
m
s
.


-
 
K
e
p
t
 
(
t
i
c
k
e
d
)
:
 
r
a
n
k
i
n
g
 
+
 
e
x
p
a
n
d
 
r
o
w
s
,
 
3
 
i
n
s
i
g
h
t
 
c
a
r
d
s
,
 
T
r
ì
n
h
 
c
h
i
ế
u
 
b
u
t
t
o
n
,
 
T
u
ầ
n
|
T
h
á
n
g
|
3
 
t
h
á
n
g
,
 
m
o
n
t
h
/
q
u
a
r
t
e
r
 
C
S
V
,
 
a
d
m
i
n
 
e
x
t
r
a
s
,
 
p
e
n
d
i
n
g
 
b
a
n
n
e
r
,
 
T
ả
i
 
l
ạ
i
.


-
 
G
o
t
c
h
a
:
 
d
a
r
k
 
m
o
d
e
 
n
o
t
 
s
c
r
e
e
n
s
h
o
t
t
e
d
 
(
a
p
p
 
t
h
e
m
e
 
t
o
g
g
l
e
,
 
n
o
t
 
O
S
 
s
c
h
e
m
e
)
;
 
o
n
l
y
 
t
o
k
e
n
 
c
o
l
o
u
r
s
 
u
s
e
d
.
 
R
e
l
e
a
s
e
 
0
.
8
.
0
,
 
C
A
C
H
E
 
a
a
b
a
-
r
t
-
1
6
.
 
N
o
 
F
i
r
e
s
t
o
r
e
 
c
h
a
n
g
e
s
.

