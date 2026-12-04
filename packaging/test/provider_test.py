import hashlib,importlib.util,io,json,tarfile,tempfile,unittest
from pathlib import Path
SPEC=importlib.util.spec_from_file_location('prepare_provider',Path(__file__).parents[1]/'prepare-provider.py')
MODULE=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(MODULE)
class ProviderArchiveTests(unittest.TestCase):
 def fixture(self,name='index.html',kind='regular',extra=False):
  directory=tempfile.TemporaryDirectory();self.addCleanup(directory.cleanup);root=Path(directory.name);archive=root/'input.tar.xz';data=b'<html>provider</html>'
  with tarfile.open(archive,'w:xz')as tar:
   item=tarfile.TarInfo(name);item.size=len(data)
   if kind=='symlink':item.type=tarfile.SYMTYPE;item.linkname='/tmp/outside';item.size=0
   tar.addfile(item,None if kind=='symlink'else io.BytesIO(data))
   if extra:tar.addfile(item,io.BytesIO(data))
  manifest={'archiveSha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'files':[{'path':'index.html','bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}]};dest=root/'dest';dest.mkdir();return archive,dest,manifest
 def test_valid_static_file_is_verified_and_extracted(self):
  archive,dest,manifest=self.fixture();MODULE.unpack(archive,dest,manifest);self.assertEqual((dest/'index.html').read_bytes(),b'<html>provider</html>')
 def test_traversal_and_link_members_are_rejected(self):
  for name,kind in [('../index.html','regular'),('index.html','symlink')]:
   archive,dest,manifest=self.fixture(name,kind)
   with self.assertRaisesRegex(ValueError,'MEMBER_INVALID'):MODULE.unpack(archive,dest,manifest)
 def test_duplicate_members_are_rejected(self):
  archive,dest,manifest=self.fixture(extra=True)
  with self.assertRaisesRegex(ValueError,'MEMBER_INVALID'):MODULE.unpack(archive,dest,manifest)
 def test_archive_or_file_hash_mismatch_is_rejected(self):
  archive,dest,manifest=self.fixture();manifest['archiveSha256']='0'*64
  with self.assertRaisesRegex(ValueError,'ARCHIVE_HASH'):MODULE.unpack(archive,dest,manifest)
  manifest['archiveSha256']=hashlib.sha256(archive.read_bytes()).hexdigest();manifest['files'][0]['sha256']='0'*64
  with self.assertRaisesRegex(ValueError,'FILE_HASH'):MODULE.unpack(archive,dest,manifest)
 def test_manifest_paths_and_size_bounds_are_rejected(self):
  for path,size in [('../outside',1),('a//b',1),('file',3*1024*1024)]:
   with self.assertRaises(ValueError):MODULE.checked_files({'files':[{'path':path,'bytes':size,'sha256':'0'*64}]})
if __name__=='__main__':unittest.main()
