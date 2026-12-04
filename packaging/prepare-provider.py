#!/usr/bin/env python3
"""Prepare only the checksum-pinned, non-personal static provider files."""
import hashlib,json,os,re,tarfile,tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def checked_files(manifest):
    files=manifest.get('files',[])
    if not isinstance(files,list) or not 1<=len(files)<=64:raise ValueError('PROVIDER_MANIFEST_INVALID')
    result={}
    for item in files:
        name=item.get('path','')
        if not isinstance(name,str)or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_./-]*',name)or any(x in ('','..','.')for x in name.split('/'))or name in result:raise ValueError('PROVIDER_PATH_INVALID')
        if not isinstance(item.get('bytes'),int)or not 0<=item['bytes']<=2*1024*1024 or not re.fullmatch(r'[a-f0-9]{64}',item.get('sha256','')):raise ValueError('PROVIDER_MANIFEST_INVALID')
        result[name]=item
    if sum(x['bytes']for x in result.values())>8*1024*1024:raise ValueError('PROVIDER_BOUNDS_INVALID')
    return result

def unpack(archive,destination,manifest):
    expected=checked_files(manifest)
    if hashlib.sha256(Path(archive).read_bytes()).hexdigest()!=manifest['archiveSha256']:raise ValueError('PROVIDER_ARCHIVE_HASH_INVALID')
    seen=set()
    with tarfile.open(archive,'r:xz')as tar:
        for item in tar:
            if item.name not in expected or item.name in seen or not item.isfile()or item.issym()or item.islnk()or item.size!=expected[item.name]['bytes']:raise ValueError('PROVIDER_ARCHIVE_MEMBER_INVALID')
            seen.add(item.name);data=tar.extractfile(item).read(2*1024*1024+1)
            if len(data)!=item.size or hashlib.sha256(data).hexdigest()!=expected[item.name]['sha256']:raise ValueError('PROVIDER_FILE_HASH_INVALID')
            target=Path(destination)/item.name;target.parent.mkdir(parents=True,exist_ok=True)
            with target.open('xb')as output:output.write(data)
            target.chmod(0o644)
    if seen!=set(expected):raise ValueError('PROVIDER_ARCHIVE_MISSING_FILES')

def prepare(root=ROOT):
    root=Path(root);vendor=root/'vendor/sportfm-tv';manifest=json.loads((vendor/'manifest.json').read_text());expected=checked_files(manifest)
    if manifest.get('archive')!='frontend-1.0.1.tar.xz'or manifest.get('containsAccountState')is not False or manifest.get('containsClientCredential')is not False:raise ValueError('PROVIDER_MANIFEST_INVALID')
    build=root/'build'
    if build.is_symlink():raise ValueError('PROVIDER_BUILD_PATH_INVALID')
    build.mkdir(mode=0o700,exist_ok=True);target=build/'provider-release'
    if target.is_symlink():raise ValueError('PROVIDER_BUILD_PATH_INVALID')
    if not target.exists():
        temporary=Path(tempfile.mkdtemp(prefix='.provider-',dir=build))
        try:unpack(vendor/manifest['archive'],temporary,manifest);temporary.rename(target)
        except BaseException:
            import shutil;shutil.rmtree(temporary);raise
    for name,item in expected.items():
        path=target/name
        if path.is_symlink()or not path.is_file()or path.resolve()!=path.absolute()or hashlib.sha256(path.read_bytes()).hexdigest()!=item['sha256']:raise ValueError('PROVIDER_PREPARED_FILE_INVALID')
    entry={'frontend':'sportfm','assetRoot':str(target.resolve()),'files':list(expected.values())}
    output=build/'provider-release-entry.json'
    if output.is_symlink():raise ValueError('PROVIDER_BUILD_PATH_INVALID')
    fd,temporary=tempfile.mkstemp(prefix='.provider-entry-',dir=build)
    try:
        with os.fdopen(fd,'w')as stream:json.dump(entry,stream,indent=2);stream.write('\n')
        os.chmod(temporary,0o600);os.replace(temporary,output)
    finally:
        if os.path.exists(temporary):os.unlink(temporary)
    return len(expected)
if __name__=='__main__':
    try:print('PINNED_STATIC_PROVIDER_READY files='+str(prepare()))
    except Exception:raise SystemExit('PROVIDER_PREPARATION_FAILED')
