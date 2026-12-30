"""Biến dữ liệu mở Overture Maps / OpenStreetMap thành js/mapdata.js cho game.
Gộp đường đôi thành một tim đường, giữ đúng hình dạng và tên đường, thu nhỏ theo tỉ lệ S."""
import json, math, sys, collections
import numpy as np
from shapely.geometry import LineString, Polygon, Point, box, shape, MultiPolygon
from shapely.ops import unary_union, transform, linemerge
from shapely.affinity import translate
from shapely.strtree import STRtree
from skimage.morphology import skeletonize
from skimage.draw import polygon as skpoly
SRC, OUT = sys.argv[1], sys.argv[2]
S = 0.36
X0, Y0 = 106.3600, 10.3540; KX = 111320 * math.cos(math.radians(Y0)); KY = 110574
P = lambda c: ((c[0] - X0) * KX, (Y0 - c[1]) * KY)
nm = lambda p: (p.get('names') or {}).get('primary')
load = lambda t: json.load(open(f'{SRC}/{t}.json'))['features']
WX = (-2360, -3480, 2120, 900); W = box(*WX)
KEEP = dict(trunk=4, secondary=3, tertiary=2, unclassified=1)
DROP = {'Cầu Rạch Miễu', 'Đỗ Văn Thống', 'Đường Trần Văn Dược', 'Vũ Mạnh', 'Quốc lộ 60'}
# hai đường nhỏ nối Lê Thị Hồng Gấm với đường bờ kè Hoàng Sa: một ở chân cầu Rạch Miễu, một ở giữa
LINK = {(-762, 160, -724, 287), (-586, 114, -581, 190), (-586, 114, -582, 180), (-581, 190, -594, 222), (-594, 222, -590, 243)}
roads = []
for f in load('segment'):
    p = f['properties']
    if p.get('subtype') == 'road' and tuple(round(v * S) for i in (0, -1) for v in P(f['geometry']['coordinates'][i])) in LINK: p['class'], p['names'] = 'unclassified', {'primary': '#'}; print('nối')
    # các đường bao quanh Quảng trường trung tâm: Hùng Vương nối dài, N1, N2, D2A
    if p.get('subtype') == 'road' and p['class'] == 'residential' and nm(p) in ('Đường N1', 'Đường N2', 'Đường D2A', 'Hùng Vương') and all(-1125 < P(c)[1] * S < -1000 and 190 < P(c)[0] * S < 350 for c in f['geometry']['coordinates']): p['class'] = 'tertiary'
    if p.get('subtype') != 'road' or p['class'] not in KEEP or nm(p) in DROP: continue
    l = LineString([P(c) for c in f['geometry']['coordinates']]).intersection(W)
    if not l.is_empty and l.centroid.x > 300 and l.centroid.y > 420: continue  # cù lao Tân Long không có cầu nối
    if l.is_empty or l.length < 2: continue
    n = (nm(p) or '')
    for a, b in (('Đường tỉnh 879', 'Nguyễn Trung Trực'), ('Quốc lộ 50', 'Tuyến tránh Mỹ Tho'), ('Đường huyện 90A', 'Đường huyện 90A')):
        if n == a: n = b
    n = n.removeprefix('Đường ') if not n.startswith(('Đường tỉnh', 'Đường huyện', 'Đường số', 'Đường N', 'Đường D')) else n
    if n == 'Vòng Xoay Trung Lương': n = 'Quốc lộ 1'
    if n == 'Vòng xoay Quảng trường': n = 'Hùng Vương'
    if n.startswith('Cầu') or n.startswith('Ngã'): n = ''
    for g in (l.geoms if hasattr(l, 'geoms') else [l]): roads.append((g, n, KEEP[p['class']]))
# 1. gộp các nhánh song song bằng khung xương của vùng đệm
R = 2.0
u = unary_union([r[0].buffer(13) for r in roads])
u = MultiPolygon([Polygon(g.exterior, [h for h in g.interiors if Polygon(h).area > 5200]) for g in (u.geoms if hasattr(u, 'geoms') else [u])])
w, h = int((WX[2] - WX[0]) / R) + 40, int((WX[3] - WX[1]) / R) + 40
px = lambda x, y: ((x - WX[0]) / R + 20, (y - WX[1]) / R + 20)
im = np.zeros((h, w), bool)
for g in u.geoms:
    for i, r in enumerate([g.exterior, *g.interiors]):
        q = np.array([px(*c) for c in r.coords]); rr, cc = skpoly(q[:, 1], q[:, 0], im.shape); im[rr, cc] = i == 0
sk = skeletonize(im)
pts = {(int(x), int(y)) for y, x in zip(*np.nonzero(sk))}
nb = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in pts]
def nb4(p):  # bỏ lân cận chéo nếu đã có đường vuông góc
    n = nb(p); return [q for q in n if q[0] == p[0] or q[1] == p[1] or not ((q[0], p[1]) in pts or (p[0], q[1]) in pts)]
deg = {p: len(nb4(p)) for p in pts}
J = {p for p in pts if deg[p] != 2}
edges, seen = [], set()
for j in J:
    for q in nb4(j):
        if (j, q) in seen: continue
        path = [j, q]; seen.add((j, q))
        while path[-1] not in J:
            n = [r for r in nb4(path[-1]) if r != path[-2]]
            if not n: break
            path.append(n[0])
        seen.add((path[-1], path[-2])); edges.append([((x - 20) * R + WX[0], (y - 20) * R + WX[1]) for x, y in path])
# 2. nút giao, gộp các nút gần nhau
key = lambda c: (round(c[0]), round(c[1]))
class DSU(dict):
    def f(s, a):
        while s.setdefault(a, a) != a: a = s[a]
        return a
def graph(edges, merge):
    d = DSU(); pos = {}
    for e in edges:
        for c in (e[0], e[-1]): pos[key(c)] = c; d.f(key(c))
    for e in edges:
        if LineString(e).length < merge: d[d.f(key(e[0]))] = d.f(key(e[-1]))
    grp = collections.defaultdict(list)
    for k in pos: grp[d.f(k)].append(pos[k])
    cen = {g: tuple(np.mean(v, 0)) for g, v in grp.items()}; out = []
    for e in edges:
        a, b = d.f(key(e[0])), d.f(key(e[-1]))
        if a == b and LineString(e).length < 260: continue
        out.append((a, b, [cen[a], *e[1:-1], cen[b]]))
    return cen, out
cen, E = graph(edges, 76)
def prune(E, L):
    while 1:
        dg = collections.Counter(x for a, b, _ in E for x in (a, b)); edge = lambda c: min(c[0] - WX[0], WX[2] - c[0], c[1] - WX[1], WX[3] - c[1]) < 34
        k = [e for e in E if not ((dg[e[0]] == 1 and not edge(e[2][0]) or dg[e[1]] == 1 and not edge(e[2][-1])) and LineString(e[2]).length < L)]
        if len(k) == len(E): return E
        E = k
E = prune(E, 150)
# nối thẳng các nút bậc 2
while 1:
    inc = collections.defaultdict(list)
    for i, (a, b, _) in enumerate(E): inc[a].append(i); inc[b].append(i)
    t = next((n for n, v in inc.items() if len(v) == 2 and v[0] != v[1]), None)
    if t is None: break
    i, j = inc[t]; A, B = E[i], E[j]; pa = A[2] if A[1] == t else A[2][::-1]; na = A[0] if A[1] == t else A[1]; pb = B[2] if B[0] == t else B[2][::-1]; nbb = B[1] if B[0] == t else B[0]
    if na == nbb: break
    E = [e for k, e in enumerate(E) if k not in (i, j)] + [(na, nbb, pa + pb[1:])]
# dựng lại đúng ô phố quanh Quảng trường trung tâm: vòng xoay, Hùng Vương nối dài, N1, N2, D2A (tọa độ game, đọc từ OpenStreetMap)
def square(E):
    g = lambda c: (c[0] * S, c[1] * S); m = lambda *p: [(x / S, z / S) for x, z in p]; ends = {}
    for a, b, p in E: ends[a] = g(p[0]); ends[b] = g(p[-1])
    near = lambda x, z: min(ends, key=lambda k: math.dist(ends[k], (x, z))); nE, nC, nF = near(342, -1120), near(348, -1041), near(350, -947); print('quảng trường', ends[nE], ends[nC], ends[nF])
    out, R = [], (243, -1000); ins = lambda c: 185 < c[0] < 262 and -1062 < c[1] < -960
    for a, b, p in E:
        mid = g(p[len(p) // 2])
        if 185 < mid[0] < 336 and -1130 < mid[1] < -960: continue
        if ins(g(p[0])): a, b, p = b, a, p[::-1]
        if ins(g(p[-1])):
            west = g(p[0])[0] < 180 or g(p[len(p) // 2])[0] < 180 and g(p[0])[1] < -900; q = [c for c in p if (g(c)[0] < 168 if west else g(c)[1] > -960)]
            p = q + m(*([(178, -1034), (205, -1018), (222, -1009)] if west else [(239.5, -975)]), R); b = 'R'
            if west: i = min(range(len(p)), key=lambda i: math.dist(g(p[i]), (122, -1063))); out.append((a, 'T', p[:i + 1])); a, p = 'T', p[i:]
        out.append((a, b, p))
    c = {'R': R, 'A': (242, -1042), 'W': (194, -1042), 'B': (279, -1042), 'D': (279, -1120), nE: ends[nE], nC: ends[nC], nF: ends[nF]}
    for a, b, v in (('R', 'A', [(242, -1020)]), ('A', 'W', []), ('A', 'B', []), ('B', nC, []), ('B', 'D', []), ('D', nE, []), ('W', 'D', [(194, -1070), (194.5, -1106), (199, -1116), (209, -1120)]), ('R', nF, [(262, -987), (290, -970), (318, -954)])): out.append((a, b, m(c[a], *v, c[b])))
    return out
E = square(E)
# 3. làm mượt, gán tên và bề rộng, đổi sang mét trong game
tree = STRtree([r[0] for r in roads])
ids = {}; NODES = []; EDGES = []
def nid(k, c):
    if k not in ids: ids[k] = len(NODES); NODES.append([round(c[0] * S, 1), round(c[1] * S, 1)])
    return ids[k]
for a, b, p in E:
    l = LineString(p).simplify(7); n = max(2, round(l.length / 17)); q = [l.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]
    for _ in range(3): q = [q[0]] + [tuple((np.array(q[i - 1]) + 2 * np.array(q[i]) + np.array(q[i + 1])) / 4) for i in range(1, len(q) - 1)] + [q[-1]]
    vote = collections.Counter(); cl = collections.Counter()
    for i in range(1, len(q) * 3):
        c = LineString(q).interpolate(i / (len(q) * 3), normalized=True)
        for k in tree.query(c.buffer(24)):
            dd = roads[k][0].distance(c)
            if dd < 24: vote[roads[k][1]] += 1 / (3 + dd); cl[roads[k][2]] += 1 / (3 + dd)
    vote.pop('', None); name = vote.most_common(1)[0][0] if vote else '#'; name = 'Đường nội ô' if name == '#' else name; k = cl.most_common(1)[0][0]
    if name == 'Hùng Vương': k = 5
    EDGES.append(dict(a=nid(a, q[0]), b=nid(b, q[-1]), n=name, k=k, p=[[round(x * S, 1), round(y * S, 1)] for x, y in q]))
HALF = {5: 12.4, 4: 9, 3: 8, 2: 6.7, 1: 5.8}
VH = 7.2 # bề rộng vỉa hè
RB = [(-2151, -3246, 'Vòng xoay Trung Lương', 11), (675, -2778, 'Vòng xoay Quảng trường', 11), (226, -843, 'Vòng xoay Nam Kỳ Khởi Nghĩa', 6.5)]
rnd = []
for x, y, n, r in RB:
    i = min(range(len(NODES)), key=lambda i: math.dist(NODES[i], (x * S, y * S))); rnd.append(dict(node=i, name=n, r=r)); print(n, 'lệch', round(math.dist(NODES[i], (x * S, y * S)), 1))
# 4. mặt đường, nước, vỉa hè, khối đất
B = box(*[v * S for v in WX]); far = B.buffer(140, join_style=2)
road = [LineString(e['p']).buffer(HALF[e['k']], cap_style=2) for e in EDGES]
inc = collections.defaultdict(list)
for e in EDGES: inc[e['a']].append(HALF[e['k']]); inc[e['b']].append(HALF[e['k']])
road += [Point(NODES[i]).buffer(max(v) * 1.02) for i, v in inc.items()]
road += [Point(NODES[r['node']]).buffer(r['r'] + 12) for r in rnd]
road = unary_union(road).buffer(4.5).buffer(-4.5).simplify(.15)
isl = unary_union([Point(NODES[r['node']]).buffer(r['r']) for r in rnd])
road = road.difference(isl)
wat = []
for f in load('water'):
    g = shape(f['geometry']); n = nm(f['properties']); c = f['properties'].get('class')
    if g.geom_type in ('Polygon', 'MultiPolygon') and c not in ('swimming_pool', 'pond'):
        wat.append(transform(lambda x, y: ((np.asarray(x) - X0) * KX * S, (Y0 - np.asarray(y)) * KY * S), g).buffer(0))
water = unary_union(wat).intersection(far).buffer(1.2).buffer(-1.2).simplify(.4)
# rạch Bảo Định đoạn nội ô rộng đúng khổ thật, để Cầu Quay và Cầu Nguyễn Trãi bắc dài qua rạch
RB_ = [f for f in load('water') if f['geometry']['type'] == 'LineString' and nm(f['properties']) == 'Sông Bảo Định']
def rb(z): return 3 + 9 * max(0, min(1, (z + 330) / 35, (-22 - z) / 30)) # dịch lòng rạch về phía đông để hai đầu cầu có chỗ lên dốc
RL_ = [LineString([(P(c)[0] * S, P(c)[1] * S) for c in f['geometry']['coordinates']]).segmentize(4) for f in RB_]
RB_ = unary_union(RL_).intersection(box(300, -330, 420, 50))
RN_ = unary_union([LineString([(x + rb(z), z) for x, z in l.coords]) for l in RL_]).intersection(box(300, -330, 435, 50)).buffer(16.5)
water = water.difference(RB_.intersection(box(300, -318, 420, -30)).buffer(17)).union(RN_).simplify(.4)
land = far.difference(water).difference(road)
bridge = road.intersection(water)
# sân vươn ra sông cho hàng chữ THÀNH PHỐ MỸ THO, bên bờ kè đường Hoàng Sa
SAN = Polygon([(-420 + .942 * u + .3355 * v, 180.3 - .3355 * u + .942 * v) for u, v in ((-24, 5), (24, 5), (24, 20.5), (-24, 20.5))])
# vườn hoa Lạc Hồng: dải công viên sát mé sông Tiền dọc đường 30 Tháng 4
LH = box(243, 60, 315, 76)
strip = road.buffer(VH).union(SAN).union(LH).difference(road)
deck = strip.intersection(water).buffer(.05) # vỉa hè vươn ra mặt nước: hành lang ven sông, hồ và hai bên cầu
water = water.difference(strip).buffer(-.8).buffer(.8)
walk = strip.buffer(-.05)
# mặt đường và vỉa hè cũ nằm dưới Cầu Quay, Cầu Nguyễn Trãi: tách riêng để không vẽ, vì js/spans.js dựng cầu vồng cao ở đó
SP = unary_union([LineString(e['p']).buffer(HALF[e['k']] + VH + .1, cap_style=2) for e in EDGES if e['n'] in ('Đinh Bộ Lĩnh', 'Nguyễn Văn Giác') and min(q[0] for q in e['p']) < 360]).intersection(RN_).buffer(.05)
# lối dạo ven Giếng Nước, sông Tiền và rạch Bảo Định trong nội ô
core = box(-90 * S, -960 * S, 1130 * S, 330 * S)
shore = far.difference(land).difference(road)
walk = walk.union(water.buffer(3.4).difference(shore).difference(road).intersection(core))
spanr, spand = road.intersection(SP), strip.intersection(SP)
road, walk, deck = road.difference(SP), walk.difference(SP), deck.difference(SP)
def rings(g, amin=3):
    out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type != 'Polygon' or q.area < amin: continue
        f = lambda r: [round(v, 1) for c in list(r.coords)[:-1] for v in c]
        out.append([f(q.exterior), *[f(h) for h in q.interiors if Polygon(h).area > 1]])
    return out
can = [f for f in load('water') if f['geometry']['type'] == 'LineString' and nm(f['properties']) == 'Sông Bảo Định']
line = max((LineString([(P(c)[0] * S, P(c)[1] * S) for c in f['geometry']['coordinates']]).intersection(B) for f in can), key=lambda g: g.length)
line = max(line.geoms, key=lambda g: g.length) if hasattr(line, 'geoms') else line
sh = lambda x, z: (x + (rb(z) if 300 < x < 420 and -330 < z < 50 else 0), z)
canal = [[round(v, 1) for v in sh(*line.interpolate(i * 8).coords[0])] for i in range(int(line.length // 8))]
D = dict(canal=canal, scale=S, side=VH, bounds=[round(v * S) for v in WX], nodes=NODES, edges=EDGES, rounds=rnd, half=HALF, road=rings(road), land=rings(land.simplify(.12)), walk=rings(walk.simplify(.12), 6), water=rings(water), deck=rings(deck.simplify(.12), 1), island=rings(isl), spanr=rings(spanr), spand=rings(spand))
json.dump(D, open(OUT + '.json', 'w'), ensure_ascii=False)
open(OUT, 'w').write('// Tạo tự động bằng tools/dung_ban_do.py. Dữ liệu © OpenStreetMap contributors, Overture Maps Foundation (ODbL).\nexport default ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('nodes', len(NODES), 'edges', len(EDGES), 'km', round(sum(LineString(e['p']).length for e in EDGES) / 1000, 1), {k: len(D[k]) for k in ('road', 'land', 'walk', 'water')}, 'KB', len(open(OUT).read()) // 1024, 'shortest', sorted(round(LineString(e['p']).length) for e in EDGES)[:12])
