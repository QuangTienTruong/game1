import sys,re,io,json,urllib.request,concurrent.futures as cf
import pyarrow.parquet as pq, pyarrow as pa
from shapely import wkb
from shapely.geometry import mapping
T,typ=sys.argv[1],sys.argv[2]; B=(106.325,10.335,106.392,10.388)
H='https://overturemaps-us-west-2.s3.amazonaws.com/'
def get(u,h={}):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read()
        except Exception as e: er=e
    raise er
fs=[];tok=''
while 1:
    x=get(H+f'?list-type=2&prefix=release/2026-12-16.0/theme={T}/type={typ}/'+tok).decode()
    fs+=[(a,int(b)) for a,b in re.findall(r'<Key>([^<]*\.parquet)</Key>.*?<Size>(\d+)',x)]
    m=re.search('<NextContinuationToken>([^<]*)',x)
    if not m:break
    tok='&continuation-token='+urllib.parse.quote(m[1],safe='')
class F(io.RawIOBase):
    def __init__(s,k,n): s.u=H+k;s.n=n;s.p=0;s.tail=None
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        if k==0:return b''
        a=s.p;T0=max(0,s.n-1500000)
        if a>=T0 and s.tail is None and k<1500000: s.tail=get(s.u,{'Range':f'bytes={T0}-{s.n-1}'})
        d=s.tail[a-T0:a-T0+k] if a>=T0 and s.tail is not None else get(s.u,{'Range':f'bytes={a}-{a+k-1}'})
        s.p+=len(d);return d
    def readinto(s,b): d=s.read(len(b));b[:len(d)]=d;return len(d)
def one(f):
    pf=pq.ParquetFile(F(*f));md=pf.metadata;idx={md.schema.column(i).path:i for i in range(md.num_columns)};rg=[]
    for i in range(md.num_row_groups):
        g=md.row_group(i);s=lambda c:g.column(idx['bbox.'+c]).statistics
        if s('xmin').min<=B[2] and s('xmax').max>=B[0] and s('ymin').min<=B[3] and s('ymax').max>=B[1]: rg.append(i)
    return [t.to_pylist() for t in [pf.read_row_group(i) for i in rg]]
out=[]
with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(one,fs):
        for t in r:
            for o in t:
                b=o['bbox']
                if b['xmin']<=B[2] and b['xmax']>=B[0] and b['ymin']<=B[3] and b['ymax']>=B[1]:
                    g=o.pop('geometry');out.append({'type':'Feature','geometry':mapping(wkb.loads(g)),'properties':o})
json.dump({'type':'FeatureCollection','features':out},open(f'/tmp/ov/{typ}.json','w'),default=str,ensure_ascii=False)
print(typ,len(fs),len(out))
