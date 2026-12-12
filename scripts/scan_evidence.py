"""Run every five minutes on a private, monitored ClamAV host. No student content leaves the host for third-party scanning."""
import datetime, io, json, os, re, shutil, struct, subprocess, urllib.parse, urllib.request, zipfile
from pathlib import Path

BASE='https://kcerxxauczxydmexcdly.supabase.co'
LIMIT=25*1024**2

def format_matches(ext, data):
    if not data or len(data)>LIMIT:return False
    prefixes={'pdf':b'%PDF-', 'blend':b'BLENDER','jpg':b'\xff\xd8\xff','jpeg':b'\xff\xd8\xff','png':b'\x89PNG\r\n\x1a\n','glb':b'glTF','step':b'ISO-10303-21;', 'stp':b'ISO-10303-21;'}
    if ext in prefixes:return data.startswith(prefixes[ext])
    if ext=='fcstd':
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            return 'Document.xml' in z.namelist() and len(z.infolist())<1500 and sum(f.file_size for f in z.infolist())<80*1024**2 and all(not f.flag_bits&1 for f in z.infolist())
    if ext=='stl':return (data.lstrip().startswith(b'solid ') and b'endsolid' in data) or (len(data)>=84 and 84+50*struct.unpack_from('<I',data,80)[0]==len(data))
    if ext=='json':return isinstance(json.loads(data), (dict,list))
    if ext=='dxf':return bool(re.match(rb'\s*0\s+SECTION\s',data)) and b'EOF' in data
    if ext=='obj':return bool(re.search(rb'(?m)^v\s+[-+.0-9]',data) and re.search(rb'(?m)^f\s+\d',data))
    return False

class LocalOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None

def request(path,body=None,binary=False):
    key=os.environ['SUPABASE_SERVICE_ROLE_KEY']
    headers={'apikey':key,'Authorization':'Bearer '+key,'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=minimal'}
    req=urllib.request.Request(BASE+path,headers=headers,data=None if body is None else json.dumps(body).encode())
    with urllib.request.build_opener(LocalOnly).open(req,timeout=40) as res:
        data=res.read(LIMIT+1)
        return data if binary else json.loads(data or b'null')

def clean(data):
    run=subprocess.run(['clamscan','--no-summary','--alert-exceeds-max=yes','--alert-encrypted=yes','--max-filesize=30M','--max-scansize=120M','-'],input=data,stdout=subprocess.DEVNULL,timeout=100,env={'PATH':os.environ['PATH']})
    if run.returncode not in (0,1):raise RuntimeError('Scanner unavailable')
    return run.returncode==0

def check(row):
    paths=row['evidence_paths']
    if not 2<=len(paths)<=8 or len(set(paths))!=len(paths):return False
    total=0
    for path in paths:
        prefix=row['user_id']+'/'+row['id']+'/'
        if not path.startswith(prefix) or not re.fullmatch(r'[a-fA-F0-9-]{36}-[a-zA-Z0-9._-]{1,100}',path[len(prefix):]):return False
        if path.rsplit('.',1)[-1].lower() not in ('pdf','blend','jpg','jpeg','png','glb','step','stp','fcstd','stl','json','dxf','obj'):return False
    for path in paths:
        data=request('/storage/v1/object/authenticated/cad-submissions/'+urllib.parse.quote(path),binary=True)
        total+=len(data)
        if not data or len(data)>LIMIT or total>90*1024**2 or not clean(data):return False
        try:
            if not format_matches(path.rsplit('.',1)[-1].lower(),data):return False
        except (ValueError,zipfile.BadZipFile,RecursionError):return False
    return True

def main():
    now=datetime.datetime.now(datetime.timezone.utc)
    db=Path('/var/lib/clamav')
    if not shutil.which('clamscan') or not any(0<=now.timestamp()-f.stat().st_mtime<172800 for f in db.glob('daily.c?d')) or not clean(b'CAD scanner health check'):
        raise RuntimeError('Scanner or definitions unavailable')
    request('/rest/v1/scanner_health',{'singleton':True,'seen_at':now.isoformat()})
    rows=request('/rest/v1/project_submissions?select=id,user_id,evidence_paths,evidence_scans(submission_id)&evidence_scans=is.null&status=eq.needs_review&project_id=gt.1&order=submitted_at.asc&limit=10')
    for row in rows:
        passed=check(row)
        request('/rest/v1/evidence_scans',{'submission_id':row['id'],'cleared':passed})
        print("Evidence cleared" if passed else "Evidence blocked")

if __name__=='__main__':main()
