"""HTTP test, loopback only, generated synthetic bytes; never call a real service."""
import json, subprocess, urllib.request, urllib.error, time
URL='http://127.0.0.1:3333'
RPC=URL+'/rpc/dm_exam_import_review'
def sql(statement):
    return subprocess.check_output(['psql','-X','-v','ON_ERROR_STOP=1','-Atc',statement],text=True).rstrip('\n')
def call(op,program=None,file_text=None,credential='synthetic-valid-00001'):
    payload={'credential':credential,'operation':op,'program_id':program,'file_text':file_text}
    data=json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode()
    req=urllib.request.Request(RPC,data=data,headers={'Content-Type':'application/json'},method='POST')
    with urllib.request.urlopen(req,timeout=45) as response:
        assert response.status==200
        return json.load(response),len(data)
for i in range(20):
    try:
        result,_=call('status')
        assert result['ok'] and len(result['programs'])==2
        break
    except (OSError,urllib.error.URLError):
        if i==19: raise
        time.sleep(1)
assert call('status',credential='synthetic-other-00001')[0]=={'ok':False,'error':'unauthorized'}
assert call('activate')[0]=={'ok':False,'error':'invalid'}
assert call('stage','standard','{}')[0]=={'ok':False,'error':'digest'}
for program,min_bytes in [('standard',4500000),('cyd',3500000)]:
    raw=sql("SELECT file_text FROM dm_private.ci_synthetic_files WHERE program='"+program+"'")
    assert len(raw.encode())>=min_bytes
    result,wire_bytes=call('stage',program,raw)
    assert result=={'ok':True,'staged':True,'program':program,'count':3},result
    assert call('stage',program,raw)[0]=={'ok':False,'error':'closed'}
    print(f'{program}: {len(raw.encode())} synthetic file bytes; {wire_bytes} HTTP request bytes; stage PASS')
assert sql("SELECT count(*) FROM dm_private.exam_rich_practice WHERE revision='old'")=='2'
assert sql("SELECT count(*) FROM dm_private.exam_import_review WHERE candidate IS NOT NULL")=='2'
try:
    urllib.request.urlopen(URL+'/exam_rich_practice',timeout=5)
    raise AssertionError('Private bank unexpectedly visible')
except urllib.error.HTTPError as e:
    assert e.code in (401,403,404),e.code
print('HTTP PASS: unauthorized, tampered, repeated, private endpoint denied; both staged, originals unchanged.')
